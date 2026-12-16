import * as z from "zod";

const slugs = z
  .string()
  .regex(/^[\w-]+(,[\w-]+)*$/)
  .optional()
  .catch(undefined);
const wholeAmount = z.int().nonnegative().max(1_000_000).optional().catch(undefined);

/**
 * Everything on the product list is in its address. A value that makes no sense
 * is ignored rather than an error, since people edit and share addresses.
 */
export const ProductListUrl = z.object({
  q: z.string().trim().max(100).optional().catch(undefined),
  /** Slugs separated by commas, as in "pantry,drinks". */
  category: slugs,
  vendor: slugs,
  /** Prices in whole euros, or whatever the store's currency is. */
  min: wholeAmount,
  max: wholeAmount,
  stock: z.literal(true).optional().catch(undefined),
  sort: z.enum(["newest", "price-asc", "price-desc", "rating"]).optional().catch(undefined),
  page: z.int().positive().catch(1).default(1),
});

export type ProductListUrl = z.output<typeof ProductListUrl>;

export const splitSlugs = (value: string | undefined) => value?.split(",") ?? [];

/** The list with one slug added, or removed if it was there. */
export const toggleSlug = (value: string | undefined, slug: string) => {
  const current = splitSlugs(value);
  const next = current.includes(slug)
    ? current.filter((candidate) => candidate !== slug)
    : [...current, slug];
  return next.length > 0 ? next.join(",") : undefined;
};

export const countFilters = ({ category, vendor, min, max, stock }: ProductListUrl) =>
  splitSlugs(category).length +
  splitSlugs(vendor).length +
  (min === undefined && max === undefined ? 0 : 1) +
  (stock ? 1 : 0);
