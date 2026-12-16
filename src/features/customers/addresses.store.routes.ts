import { RouteError } from "@better-rest/server";
import { and, eq } from "drizzle-orm";
import * as z from "zod";

import { ShippingAddressSchema } from "@/features/checkout/shipping-address.ts";
import { customerRoute } from "@/server/base.ts";
import { customerAddressTable } from "@/server/db/schema.ts";

const addressIdParams = z.object({
  addressId: z.coerce.number<number>().int().positive(),
});

const ownAddress = (addressId: number, customerId: number) =>
  and(eq(customerAddressTable.id, addressId), eq(customerAddressTable.customerId, customerId));

export const addressesRoutes = {
  list: customerRoute.get("/users/address").handler(async ({ context }) => {
    return await context.db.query.customerAddress.findMany({
      where: { customerId: context.customer.id },
      orderBy: { id: "desc" },
    });
  }),

  create: customerRoute
    .post("/users/address")
    .body(ShippingAddressSchema)
    .handler(async ({ body, context }) => {
      const [address] = await context.db
        .insert(customerAddressTable)
        .values({ customerId: context.customer.id, ...body })
        .returning();

      return address;
    }),

  update: customerRoute
    .patch("/users/address/:addressId")
    .params(addressIdParams)
    .body(ShippingAddressSchema)
    .handler(async ({ params, body, context }) => {
      const [address] = await context.db
        .update(customerAddressTable)
        .set(body)
        .where(ownAddress(params.addressId, context.customer.id))
        .returning();

      if (!address) throw new RouteError("NOT_FOUND", { status: 404 });
      return address;
    }),

  delete: customerRoute
    .delete("/users/address/:addressId")
    .params(addressIdParams)
    .handler(async ({ params, context }) => {
      const [deleted] = await context.db
        .delete(customerAddressTable)
        .where(ownAddress(params.addressId, context.customer.id))
        .returning({ id: customerAddressTable.id });
      if (!deleted) throw new RouteError("NOT_FOUND", { status: 404 });
    }),
};
