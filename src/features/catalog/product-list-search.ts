import * as z from "zod";

const id = z.coerce.number<number>().int().positive();
const cents = z.coerce.number<number>().int().nonnegative();

/** Filters of the product list. */
export const ProductListSearch = z.object({
  q: z
    .string()
    .trim()
    .max(100)
    .optional()
    .describe(
      "Words to find in product names, categories and makers. Leave out to list everything",
    ),
  categories: z.array(id).max(50).optional().describe("Only products of these category IDs"),
  vendors: z.array(id).max(50).optional().describe("Only products of these vendor IDs"),
  minPriceCents: cents.optional().describe("Only products that cost at least this, in cents"),
  maxPriceCents: cents.optional().describe("Only products that cost at most this, in cents"),
  inStock: z.stringbool().optional().describe("Only products that can be bought right now"),
  featured: z.stringbool().optional().describe("Only products the store features"),
  sort: z
    .enum(["newest", "price-asc", "price-desc", "rating"])
    .optional()
    .describe("Order of the results. By default the best matches or newest come first"),
  page: z.coerce.number<number>().int().positive().default(1),
});
