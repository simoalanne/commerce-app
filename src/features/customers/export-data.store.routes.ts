import { customerRoute } from "@/server/base.ts";

/** Everything stored about the signed-in customer. */
export const exportDataRoute = customerRoute
  .get("/users/account/export")
  .handler(async ({ context }) => {
    const account = await context.db.query.customerAccount.findFirst({
      where: { id: context.customer.id },
      columns: {},
      with: {
        user: { columns: { email: true, name: true } },
        customerSavedCartItems: true,
        customerFavoriteProducts: true,
        customerFavoriteVendors: true,
        addresses: true,
        orders: {
          with: {
            // Cost prices are not the customer's data.
            orderItems: { columns: { unitCostPriceCents: false } },
            reviews: { with: { images: true } },
          },
        },
      },
    });

    return account ?? null;
  });
