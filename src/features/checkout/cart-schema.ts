import * as z from "zod";

/** The cart as checkout sends it: items by SKU, with the price the customer saw. */
export const CheckoutCartSchema = z
  .record(
    z.string(),
    z.object({
      quantity: z.int().min(1, "Quantity must be at least 1").max(99, "Quantity cannot exceed 99"),
      unitPriceCents: z.int().nonnegative(),
    }),
  )
  .refine((cart) => Object.keys(cart).length > 0, { message: "Cart cannot be empty" });

export type CheckoutCart = z.output<typeof CheckoutCartSchema>;
