import { RouteError } from "@better-rest/server";
import { and, eq, sql } from "drizzle-orm";
import * as z from "zod";

import {
  activeStorefrontVendorWhere,
  activeStorefrontProductWhere,
} from "@/features/catalog/storefront-visibility.ts";
import { AccountDeletionBlockedByPaidOrders } from "@/features/customers/account-errors.ts";
import { customerRoute, customerTxRoute } from "@/server/base.ts";
import { isForeignKeyViolation, isUniqueViolation } from "@/server/db/errors.ts";
import {
  customerAccountTable,
  customerFavoriteProductTable,
  customerFavoriteVendorTable,
  customerSavedCartItemTable,
  orderTable,
  userTable,
} from "@/server/db/schema.ts";

const idParams = z.object({ id: z.coerce.number<number>().int().positive() });

const setSavedCartItems = z
  .array(
    z.object({
      productId: z.int().positive(),
      quantity: z.int().min(1).max(99),
    }),
  )
  .max(99, "Cart can contain at most 99 different items");

const throwBadAccountItemWrite = (
  error: unknown,
  messages: {
    duplicate: string;
    missingTarget: string;
  },
) => {
  if (isUniqueViolation(error)) {
    throw new RouteError("BAD_REQUEST", {
      status: 400,
      message: messages.duplicate,
    });
  }

  if (isForeignKeyViolation(error)) {
    throw new RouteError("BAD_REQUEST", {
      status: 400,
      message: messages.missingTarget,
    });
  }

  throw error;
};

const assertUniqueProductIds = (items: Array<{ productId: number }>) => {
  const productIds = new Set<number>();

  for (const item of items) {
    if (productIds.has(item.productId)) {
      throw new RouteError("BAD_REQUEST", {
        status: 400,
        message: "Duplicate saved cart product",
      });
    }

    productIds.add(item.productId);
  }
};

export const accountRoutes = {
  // Orders are kept for the company's books, without who made them.
  delete: customerTxRoute
    .delete("/users/account")
    .error(AccountDeletionBlockedByPaidOrders)
    .handler(async ({ context: { db, customer } }) => {
      const paidOrder = await db.query.order.findFirst({
        where: { customerId: customer.id, status: "PAID" },
        columns: { id: true },
      });
      if (paidOrder) throw new AccountDeletionBlockedByPaidOrders();

      await db
        .update(orderTable)
        .set({
          orderDetails: sql`${orderTable.orderDetails}
            || jsonb_build_object(
              'customer',
              COALESCE(${orderTable.orderDetails}->'customer', '{}'::jsonb)
                || jsonb_build_object(
                  'name', 'Deleted customer', 'email', 'deleted@example.invalid', 'phone', ''
                ),
              'shippingAddress',
              COALESCE(${orderTable.orderDetails}->'shippingAddress', '{}'::jsonb)
                || jsonb_build_object(
                  'line1', 'Deleted address', 'line2', NULL, 'postalCode', '', 'city', 'Deleted'
                )
            )`,
        })
        .where(eq(orderTable.customerId, customer.id));
      // Sessions, the customer account and everything saved in it cascade.
      await db.delete(userTable).where(eq(userTable.id, customer.userId));
    }),

  getSavedCart: customerRoute.get("/users/account/saved-cart").handler(async ({ context }) => {
    const cartItems = await context.db.query.customerSavedCartItem.findMany({
      where: {
        customerAccountId: context.customer.id,
        product: activeStorefrontProductWhere(),
      },
      columns: {
        productId: true,
        quantity: true,
        addedAt: true,
      },
      orderBy: {
        addedAt: "desc",
      },
    });

    return cartItems.map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
      addedAt: item.addedAt,
    }));
  }),

  setSavedCart: customerTxRoute
    .put("/users/account/saved-cart")
    .body(
      z.object({
        items: setSavedCartItems,
      }),
    )
    .handler(async ({ body, context }) => {
      const { db, customer } = context;
      const { items } = body;

      assertUniqueProductIds(items);

      try {
        await db
          .delete(customerSavedCartItemTable)
          .where(eq(customerSavedCartItemTable.customerAccountId, customer.id));

        if (items.length > 0) {
          await db.insert(customerSavedCartItemTable).values(
            items.map((item) => ({
              customerAccountId: customer.id,
              productId: item.productId,
              quantity: item.quantity,
            })),
          );
        }
      } catch (error) {
        throwBadAccountItemWrite(error, {
          duplicate: "Duplicate saved cart product",
          missingTarget: "Saved cart product does not exist",
        });
      }
    }),

  getFavoriteProducts: customerRoute
    .get("/users/account/favorite-products")
    .handler(async ({ context }) => {
      const products = await context.db.query.customerFavoriteProduct.findMany({
        where: {
          customerAccountId: context.customer.id,
          product: activeStorefrontProductWhere(),
        },
        columns: {
          productId: true,
          addedAt: true,
        },
        orderBy: {
          addedAt: "desc",
        },
      });

      return products.map((item) => ({
        id: item.productId,
        addedAt: item.addedAt,
      }));
    }),

  addFavoriteProduct: customerRoute
    .post("/users/account/favorite-products/:id")
    .params(idParams)
    .handler(async ({ params, context }) => {
      try {
        await context.db.insert(customerFavoriteProductTable).values({
          customerAccountId: context.customer.id,
          productId: params.id,
        });
      } catch (error) {
        throwBadAccountItemWrite(error, {
          duplicate: "Product is already favorited",
          missingTarget: "Favorite product does not exist",
        });
      }
    }),

  removeFavoriteProduct: customerRoute
    .delete("/users/account/favorite-products/:id")
    .params(idParams)
    .handler(async ({ params, context }) => {
      await context.db
        .delete(customerFavoriteProductTable)
        .where(
          and(
            eq(customerFavoriteProductTable.customerAccountId, context.customer.id),
            eq(customerFavoriteProductTable.productId, params.id),
          ),
        );
    }),

  getFavoriteVendors: customerRoute
    .get("/users/account/favorite-vendors")
    .handler(async ({ context }) => {
      const vendors = await context.db.query.customerFavoriteVendor.findMany({
        where: {
          customerAccountId: context.customer.id,
          vendor: activeStorefrontVendorWhere(),
        },
        columns: {
          vendorId: true,
          addedAt: true,
        },
        orderBy: {
          addedAt: "desc",
        },
      });

      return vendors.map((item) => ({
        id: item.vendorId,
        addedAt: item.addedAt,
      }));
    }),

  addFavoriteVendor: customerRoute
    .post("/users/account/favorite-vendors/:id")
    .params(idParams)
    .handler(async ({ params, context }) => {
      try {
        await context.db.insert(customerFavoriteVendorTable).values({
          customerAccountId: context.customer.id,
          vendorId: params.id,
        });
      } catch (error) {
        throwBadAccountItemWrite(error, {
          duplicate: "Vendor is already favorited",
          missingTarget: "Favorite vendor does not exist",
        });
      }
    }),

  removeFavoriteVendor: customerRoute
    .delete("/users/account/favorite-vendors/:id")
    .params(idParams)
    .handler(async ({ params, context }) => {
      await context.db
        .delete(customerFavoriteVendorTable)
        .where(
          and(
            eq(customerFavoriteVendorTable.customerAccountId, context.customer.id),
            eq(customerFavoriteVendorTable.vendorId, params.id),
          ),
        );
    }),

  getPreferences: customerRoute.get("/users/account/preferences").handler(async ({ context }) => {
    const account = await context.db.query.customerAccount.findFirst({
      where: { id: context.customer.id },
      columns: { preferredLocale: true },
    });
    if (!account) throw new RouteError("NOT_FOUND", { status: 404 });

    return { preferredLocale: account.preferredLocale };
  }),

  setPreferences: customerRoute
    .put("/users/account/preferences")
    .body(
      z.object({
        preferredLocale: z.string(),
      }),
    )
    .handler(async ({ body, context }) => {
      await context.db
        .update(customerAccountTable)
        .set({ preferredLocale: body.preferredLocale })
        .where(eq(customerAccountTable.id, context.customer.id));
    }),
};
