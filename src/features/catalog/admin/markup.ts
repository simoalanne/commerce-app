export const defaultMarkupPercent = 0;

export const roundPercent = (value: number) => Math.round(value * 10) / 10;

/** Prices are integer cents. */
export const getSalesPriceFromMarkup = (costPriceCents: number, markupPercent: number) =>
  Math.round(costPriceCents * (1 + markupPercent / 100));

export const getCostPriceFromMarkup = (salesPriceCents: number, markupPercent: number) =>
  Math.round(salesPriceCents / (1 + markupPercent / 100));

/** The markup of a sales price over its cost price, never below zero. */
export const getMarkupPercent = (costPriceCents: number, salesPriceCents: number) => {
  if (costPriceCents <= 0) return defaultMarkupPercent;

  return Math.max(0, roundPercent(((salesPriceCents - costPriceCents) / costPriceCents) * 100));
};

/** The markup a product should have: its category's, else the store's. */
export const getExpectedMarkupPercent = (
  defaults: {
    defaultMarkupPercent: number;
    categories: { id: number; markupPercent: number | null }[];
  },
  categoryId: number | null,
) =>
  defaults.categories.find((category) => category.id === categoryId)?.markupPercent ??
  defaults.defaultMarkupPercent;
