import * as z from "zod";

/** Filters of the product list: the API's query and the page's URL. */
export const ProductListSearch = z.object({
  q: z
    .string()
    .trim()
    .max(100)
    .optional()
    .describe(
      "Words to find in product names, categories and makers. Leave out to list everything",
    ),
  category: z.coerce
    .number<number>()
    .int()
    .positive()
    .optional()
    .describe("Only products of this category ID"),
  featured: z.stringbool().optional().describe("Only products the store features"),
  sort: z
    .enum(["newest", "price-asc", "price-desc"])
    .optional()
    .describe("Order of the results. By default the best matches or newest come first"),
  page: z.coerce.number<number>().int().positive().default(1),
});
