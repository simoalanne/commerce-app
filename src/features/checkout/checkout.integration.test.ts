import { isDefinedError, safe } from "@better-rest/server";
import { sql } from "drizzle-orm";

import { handlePaymentRequest } from "@/server/payments/payment-requests.ts";
import type { PaymentProvider } from "@/server/payments/provider.ts";
import { createTestPaymentProvider } from "@/server/payments/test-provider.ts";
import { db, jobQueue } from "@/server/testing/database.ts";
import { createProduct } from "@/server/testing/factories.ts";
import { createStoreClient } from "@/server/testing/test-client.ts";
import { createTestContext, testEnv, testStorage } from "@/server/testing/test-context.ts";

// The whole purchase over the API and the test payment page, as a browser
// does it: cookies go back and forth, redirects are followed by hand.

const testProvider = createTestPaymentProvider({
  publicUrl: testEnv.PUBLIC_URL,
  secret: testEnv.APP_SECRET,
});

const clientWith = (provider: PaymentProvider = testProvider) =>
  createStoreClient({ deps: { storage: testStorage, payments: { TEST: provider } } });
const client = clientWith();

const deps = createTestContext({
  db,
  jobQueue,
  storage: testStorage,
  payments: { TEST: testProvider },
});

const checkoutBody = (sku: string, quantity = 1, promoCode?: string) => ({
  provider: "TEST" as const,
  cart: { [sku]: { quantity, unitPriceCents: 990 } },
  shippingAddress: {
    line1: "1 Test Street",
    line2: null,
    postalCode: "10001",
    city: "Springfield",
    country: "US",
  },
  recipient: {
    email: "buyer@example.com",
    phone: "+1555401112222",
    firstName: "Test",
    lastName: "Buyer",
  },
  ...(promoCode ? { promoCode } : {}),
});

const startCheckout = async (sku: string, quantity = 1) => {
  const { body, cookies } = await client.checkout.createPayment({
    body: checkoutBody(sku, quantity),
  });
  const [cookie = ""] = cookies;
  return { orderId: body.orderId, redirectUrl: body.redirectUrl ?? "", cookie };
};

const choose = (redirectUrl: string, scenario: string) =>
  handlePaymentRequest(
    new Request(`${redirectUrl}&scenario=${scenario}`, { method: "POST" }),
    deps,
  );

const readStock = async (id: number) => {
  const product = await db.query.product.findFirst({
    where: { id },
    columns: { currentStock: true, reservedStock: true },
  });
  return product && [product.currentStock, product.reservedStock];
};

const countJobs = async (name: string, orderId: number) =>
  (
    await db.execute<{ id: string }>(sql`
      SELECT id FROM pgboss.job
      WHERE name = ${name} AND data @> ${JSON.stringify({ orderId })}::jsonb
    `)
  ).rows.length;

describe("checkout", () => {
  it("reserves stock, lets only the buyer's browser see the order, and takes the payment", async () => {
    const product = await createProduct({ currentStock: 5 });
    const { orderId, redirectUrl, cookie } = await startCheckout(product.sku, 2);

    expect(await readStock(product.id)).toEqual([5, 2]);
    expect(cookie).toMatch(/HttpOnly; SameSite=Lax/);
    const request = { params: { orderId } };
    expect((await client.orders.getById({ ...request, headers: { cookie } })).body).toMatchObject({
      status: "PENDING",
      pricing: { chargedTotalCents: 1980 },
    });
    expect((await safe(client.orders.getById(request))).error).toHaveProperty("status", 404);

    const response = await choose(redirectUrl, "pay");

    expect(response.headers.get("location")).toBe(`${testEnv.PUBLIC_URL}/orders/${orderId}`);
    expect((await client.orders.getById({ ...request, headers: { cookie } })).body.status).toBe(
      "PAID",
    );
    expect(await readStock(product.id)).toEqual([3, 0]);
    expect(await countJobs("sendOrderConfirmationEmail", orderId)).toBe(1);
  });

  it("serves the receipt of a paid order to its buyer", async () => {
    const product = await createProduct({ currentStock: 5 });
    const { orderId, redirectUrl, cookie } = await startCheckout(product.sku);
    await choose(redirectUrl, "pay");

    const { body, headers } = await client.orders.downloadInvoice({
      params: { orderId },
      headers: { cookie },
    });

    expect(headers["content-disposition"]).toContain(`receipt-${orderId}.pdf`);
    expect((await body.text()).startsWith("%PDF")).toBe(true);
  });

  it("releases the stock when the payment is canceled", async () => {
    const product = await createProduct({ currentStock: 5 });
    const { redirectUrl } = await startCheckout(product.sku, 2);

    const response = await choose(redirectUrl, "cancel");

    expect(response.headers.get("location")).toContain("/checkout?payment=canceled");
    expect(await readStock(product.id)).toEqual([5, 0]);
  });

  it("takes stock and confirms once when the payment is reported twice", async () => {
    const product = await createProduct({ currentStock: 5 });
    const { orderId, redirectUrl } = await startCheckout(product.sku, 2);

    await choose(redirectUrl, "pay-twice");

    expect(await readStock(product.id)).toEqual([3, 0]);
    expect(await countJobs("sendOrderConfirmationEmail", orderId)).toBe(1);
  });

  it("recovers an order that is paid after it expired", async () => {
    const product = await createProduct({ currentStock: 5 });
    const { orderId, redirectUrl, cookie } = await startCheckout(product.sku, 2);

    await choose(redirectUrl, "pay-late");

    const { body } = await client.orders.getById({ params: { orderId }, headers: { cookie } });
    expect(body.status).toBe("PAID");
    expect(await readStock(product.id)).toEqual([3, 0]);
  });

  it("settles nothing through a test payment link that was changed", async () => {
    const product = await createProduct({ currentStock: 5 });
    const { redirectUrl } = await startCheckout(product.sku);
    const url = new URL(redirectUrl);
    const [payload = "", signature = ""] = (url.searchParams.get("payment") ?? "").split(".");
    const payment = JSON.parse(Buffer.from(payload, "base64url").toString());
    const forged = Buffer.from(JSON.stringify({ ...payment, orderId: payment.orderId + 1 }));
    url.searchParams.set("payment", `${forged.toString("base64url")}.${signature}`);

    expect((await choose(url.toString(), "pay")).status).toBe(400);
    expect(await readStock(product.id)).toEqual([5, 1]);
  });

  it("sells the last item to only one of two buyers at once", async () => {
    const product = await createProduct({ currentStock: 1 });

    const results = await Promise.all(
      [1, 2].map(() => safe(client.checkout.createPayment({ body: checkoutBody(product.sku) }))),
    );

    const errors = results.flatMap(({ error }) => (error ? [error] : []));
    expect(errors).toHaveLength(1);
    const [error] = errors;
    expect(isDefinedError(error) && error.code === "INSUFFICIENT_STOCK" && error.data).toEqual([
      { sku: product.sku, availableStock: 0 },
    ]);
    expect(await readStock(product.id)).toEqual([1, 1]);
  });

  it("leaves no order or reservation behind when the provider fails", async () => {
    const product = await createProduct({ currentStock: 5 });
    const failing = clientWith({
      ...testProvider,
      createPayment: async () => {
        throw new Error("provider is down");
      },
    });

    const { error } = await safe(
      failing.checkout.createPayment({ body: checkoutBody(product.sku, 2) }),
    );

    expect(error).toHaveProperty("status", 500);
    expect(await readStock(product.id)).toEqual([5, 0]);
    expect(await db.query.orderItem.findFirst({ where: { productId: product.id } })).toBe(
      undefined,
    );
  });

  it("rejects a price that changed, a limit that is exceeded and an unknown code", async () => {
    const product = await createProduct({ currentStock: 9, purchaseLimitPerOrder: 2 });
    const codeOf = async (body: ReturnType<typeof checkoutBody>) => {
      const { error } = await safe(client.checkout.createPayment({ body }));
      return isDefinedError(error) ? error.code : error;
    };
    const stale = checkoutBody(product.sku);
    stale.cart = { [product.sku]: { quantity: 1, unitPriceCents: 1 } };

    expect(await codeOf(stale)).toBe("PRICE_MISMATCH");
    expect(await codeOf(checkoutBody(product.sku, 3))).toBe("PURCHASE_LIMIT_EXCEEDED");
    expect(await codeOf(checkoutBody(product.sku, 1, "NOPE"))).toBe("INVALID_PROMO_CODE");
    expect(await readStock(product.id)).toEqual([9, 0]);
  });
});
