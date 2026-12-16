/** VAT included in a gross amount, in cents. */
const getIncludedVatCents = (grossCents: number, vatRate: number) =>
  Math.round((grossCents * vatRate) / (100 + vatRate));

type OrderPricingInput = {
  itemsSubtotalCents: number;
  /** Whole percent, one flat rate for everything. */
  vatRate: number;
  discountType?: "PERCENT" | "FIXED";
  /** Percent for PERCENT, cents for FIXED. */
  discountValue?: number;
};

/** Totals of an order. The store and the API share it, so they agree to the cent. */
export const calculateOrderPricing = ({
  itemsSubtotalCents,
  vatRate,
  discountType,
  discountValue = 0,
}: OrderPricingInput) => {
  const itemsDiscountCents =
    !discountType || !discountValue
      ? null
      : discountType === "PERCENT"
        ? Math.round((itemsSubtotalCents * discountValue) / 100)
        : Math.min(itemsSubtotalCents, discountValue);
  const discountedItemsSubtotalCents =
    itemsDiscountCents === null ? null : itemsSubtotalCents - itemsDiscountCents;
  const chargedTotalCents = discountedItemsSubtotalCents ?? itemsSubtotalCents;

  return {
    itemsSubtotalCents,
    itemsDiscountCents,
    discountedItemsSubtotalCents,
    chargedTotalCents,
    vatRate,
    includedVatCents: getIncludedVatCents(chargedTotalCents, vatRate),
  };
};
