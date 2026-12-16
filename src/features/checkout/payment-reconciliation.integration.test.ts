import { inArray } from "drizzle-orm";

import { reconcilePayment } from "@/features/checkout/payment-reconciliation.ts";
import {
  categoryTable,
  orderItemTable,
  orderTable,
  productTable,
  userTable,
  vendorTable,
} from "@/server/db/schema.ts";
import { assertOrderStatus, assertStock } from "@/server/testing/asserts.ts";
import { db, jobQueue } from "@/server/testing/database.ts";
import {
  createCategory,
  createCustomerAccount,
  createOrder,
  createVendor,
  createProduct,
} from "@/server/testing/factories.ts";

const createdCategoryIds = new Set<number>();
const createdOrderIds = new Set<number>();
const createdVendorIds = new Set<number>();
const createdProductSkus = new Set<string>();
const createdUserIds = new Set<string>();

afterEach(async () => {
  if (createdOrderIds.size > 0) {
    await db.delete(orderTable).where(inArray(orderTable.id, [...createdOrderIds]));
    createdOrderIds.clear();
  }

  if (createdProductSkus.size > 0) {
    await db.delete(productTable).where(inArray(productTable.sku, [...createdProductSkus]));
    createdProductSkus.clear();
  }

  if (createdVendorIds.size > 0) {
    await db.delete(vendorTable).where(inArray(vendorTable.id, [...createdVendorIds]));
    createdVendorIds.clear();
  }

  if (createdCategoryIds.size > 0) {
    await db.delete(categoryTable).where(inArray(categoryTable.id, [...createdCategoryIds]));
    createdCategoryIds.clear();
  }

  if (createdUserIds.size > 0) {
    await db.delete(userTable).where(inArray(userTable.id, [...createdUserIds]));
    createdUserIds.clear();
  }
});

const createReconciliationScenario = async ({
  provider = "STRIPE",
  paymentId = null,
  orderStatus = "PENDING",
  currentStock = 10,
  reservedStock = 2,
  quantity = 2,
}: {
  provider?: "STRIPE" | "PAYTRAIL";
  paymentId?: string | null;
  orderStatus?: "PENDING" | "PAID" | "EXPIRED" | "SHIPPED";
  currentStock?: number;
  reservedStock?: number;
  quantity?: number;
} = {}) => {
  const category = await createCategory();
  createdCategoryIds.add(category.id);

  const vendor = await createVendor();
  createdVendorIds.add(vendor.id);

  const customer = await createCustomerAccount();
  createdUserIds.add(customer.userId);

  const product = await createProduct({
    categoryId: category.id,
    vendorId: vendor.id,
    currentStock,
    reservedStock,
    costPriceCents: 990,
    salesPriceCents: 990,
  });
  createdProductSkus.add(product.sku);

  const order = await createOrder({
    customerId: customer.id,
    itemsSubtotalCents: 1980,
    chargedTotalCents: 1980,
    status: orderStatus,
    paymentId,
    paymentProvider: provider,
    orderDetails: {
      customer: {
        name: "Webhook Customer",
        email: "customer@example.com",
        phone: "+1555401112224",
      },
      shippingAddress: {
        line1: "1 Webhook Street",
        line2: null,
        postalCode: "10001",
        city: "Springfield",
        country: "US",
      },
    },
  });
  createdOrderIds.add(order.id);
  await db.insert(orderItemTable).values([
    {
      orderId: order.id,
      sku: product.sku,
      name: product.name.en ?? "",
      quantity,
      unitCostPriceCents: product.costPriceCents,
      unitSalesPriceCents: 990,
      productId: product.id,
      vendorId: vendor.id,
      vendorName: vendor.name,
    },
  ]);

  return { order, product };
};

describe("payment reconciliation integration", () => {
  it("marks a pending Stripe order as paid, commits stock, and exits idempotently on repeat", async () => {
    const { order, product } = await createReconciliationScenario();

    const first = await reconcilePayment(
      {
        provider: "STRIPE",
        orderId: order.id,
        paymentId: "pi_paid_1",
        result: "paid",
      },
      { db, jobQueue },
    );
    const second = await reconcilePayment(
      {
        provider: "STRIPE",
        orderId: order.id,
        paymentId: "pi_paid_1",
        result: "paid",
      },
      { db, jobQueue },
    );

    const updatedOrder = await db.query.order.findFirst({
      where: { id: order.id },
    });
    const updatedProduct = await db.query.product.findFirst({
      where: { sku: product.sku },
    });

    expect(first).toBe("paid");
    expect(second).toBe("ignored");
    assertOrderStatus(updatedOrder, "PAID");
    assertStock(updatedProduct, 8);
    expect(updatedProduct?.reservedStock).toBe(0);
  });

  it("recovers a late-paid order after expiry when stock is still available", async () => {
    const { order, product } = await createReconciliationScenario({
      provider: "PAYTRAIL",
      orderStatus: "EXPIRED",
      currentStock: 10,
      reservedStock: 0,
    });

    const result = await reconcilePayment(
      {
        provider: "PAYTRAIL",
        orderId: order.id,
        paymentId: "pt_paid_1",
        result: "paid",
      },
      { db, jobQueue },
    );

    const updatedOrder = await db.query.order.findFirst({
      where: { id: order.id },
    });
    const updatedProduct = await db.query.product.findFirst({
      where: { sku: product.sku },
    });

    expect(result).toBe("recovered");
    assertOrderStatus(updatedOrder, "PAID");
    expect(updatedOrder?.paymentId).toBe("pt_paid_1");
    assertStock(updatedProduct, 8);
    expect(updatedProduct?.reservedStock).toBe(0);
  });

  it("marks a pending Paytrail order as expired and releases stock on cancel callback", async () => {
    const { order, product } = await createReconciliationScenario({
      provider: "PAYTRAIL",
    });

    const first = await reconcilePayment(
      {
        provider: "PAYTRAIL",
        orderId: order.id,
        paymentId: "pt_canceled_1",
        result: "canceled",
      },
      { db, jobQueue },
    );
    const second = await reconcilePayment(
      {
        provider: "PAYTRAIL",
        orderId: order.id,
        paymentId: "pt_canceled_1",
        result: "canceled",
      },
      { db, jobQueue },
    );

    const updatedOrder = await db.query.order.findFirst({
      where: { id: order.id },
    });
    const updatedProduct = await db.query.product.findFirst({
      where: { sku: product.sku },
    });

    expect(first).toBe("canceled");
    expect(second).toBe("ignored");
    assertOrderStatus(updatedOrder, "EXPIRED");
    expect(updatedOrder?.paymentId).toBe("pt_canceled_1");
    assertStock(updatedProduct, 10);
    expect(updatedProduct?.reservedStock).toBe(0);
  });

  it("recovers a late-paid order and records uncommitted quantity when stock is short", async () => {
    const { order, product } = await createReconciliationScenario({
      provider: "PAYTRAIL",
      orderStatus: "EXPIRED",
      currentStock: 1,
      reservedStock: 0,
      quantity: 2,
    });

    const result = await reconcilePayment(
      {
        provider: "PAYTRAIL",
        orderId: order.id,
        paymentId: "pt_paid_2",
        result: "paid",
      },
      { db, jobQueue },
    );

    const updatedOrder = await db.query.order.findFirst({
      where: { id: order.id },
    });
    const updatedProduct = await db.query.product.findFirst({
      where: { sku: product.sku },
    });
    const updatedOrderItem = await db.query.orderItem.findFirst({
      where: { orderId: order.id },
    });
    if (!updatedOrderItem) throw new Error("updatedOrderItem not found");

    expect(result).toBe("recovered");
    assertOrderStatus(updatedOrder, "PAID");
    expect(updatedOrder?.paymentId).toBe("pt_paid_2");
    assertStock(updatedProduct, 0);
    expect(updatedProduct?.reservedStock).toBe(0);
    expect(updatedOrderItem.uncommittedQuantity).toBe(1);
  });

  it("rejects an event for an order that does not exist", async () => {
    const result = await reconcilePayment(
      {
        provider: "STRIPE",
        orderId: 99999999,
        paymentId: "pi_missing",
        result: "paid",
      },
      { db, jobQueue },
    );

    expect(result).toBe("rejected");
  });

  it("rejects an event of another payment or provider, and changes nothing", async () => {
    const { order, product } = await createReconciliationScenario({
      provider: "PAYTRAIL",
      paymentId: "pt_expected",
    });
    const event = { orderId: order.id, result: "paid" as const };

    const otherPayment = await reconcilePayment(
      { ...event, provider: "PAYTRAIL", paymentId: "pt_other" },
      { db, jobQueue },
    );
    const otherProvider = await reconcilePayment(
      { ...event, provider: "STRIPE", paymentId: "pt_expected" },
      { db, jobQueue },
    );

    expect([otherPayment, otherProvider]).toEqual(["rejected", "rejected"]);
    const updatedOrder = await db.query.order.findFirst({ where: { id: order.id } });
    assertOrderStatus(updatedOrder, "PENDING");
    const updatedProduct = await db.query.product.findFirst({ where: { sku: product.sku } });
    expect(updatedProduct).toMatchObject({ currentStock: 10, reservedStock: 2 });
  });

  it("settles once when the same payment is reported many times at once", async () => {
    const { order, product } = await createReconciliationScenario();

    const outcomes = await Promise.all(
      Array.from({ length: 5 }, () =>
        reconcilePayment(
          { provider: "STRIPE", orderId: order.id, paymentId: "pi_same", result: "paid" },
          { db, jobQueue },
        ),
      ),
    );

    expect(outcomes.toSorted()).toEqual(["ignored", "ignored", "ignored", "ignored", "paid"]);
    const updatedProduct = await db.query.product.findFirst({ where: { sku: product.sku } });
    expect(updatedProduct).toMatchObject({ currentStock: 8, reservedStock: 0 });
  });
});
