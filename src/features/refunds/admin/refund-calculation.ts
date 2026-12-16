type ItemRefund = {
  quantity: number;
  restockQuantity: number | null;
  amountCents: number;
};

export type ItemRefunds = Record<number, ItemRefund>;

/** What is left to refund on one order item, as the order API reports it. */
export type RefundableItem = {
  orderItemId: number;
  refundableQuantity: number;
  refundableAmountCents: number;
};

export const unitsToCents = (amount: number) => Math.round(amount * 100);

const clampCents = (amountCents: number, maxAmountCents: number) =>
  Math.max(0, Math.min(maxAmountCents, amountCents));

const without = (refunds: ItemRefunds, orderItemId: number) => {
  const { [orderItemId]: _removed, ...rest } = refunds;
  return rest;
};

/** Changing the quantity prices it at the unit price, up to what is left. */
export const setRefundQuantity = (
  refunds: ItemRefunds,
  item: RefundableItem,
  unitPriceCents: number,
  quantity: number,
): ItemRefunds => {
  const clamped = Math.max(0, Math.min(item.refundableQuantity, quantity));
  const previous = refunds[item.orderItemId];
  if (clamped <= 0 && (previous?.amountCents ?? 0) <= 0) return without(refunds, item.orderItemId);

  return {
    ...refunds,
    [item.orderItemId]: {
      quantity: clamped,
      restockQuantity: previous?.restockQuantity ?? null,
      amountCents:
        clamped > 0
          ? clampCents(unitPriceCents * clamped, item.refundableAmountCents)
          : (previous?.amountCents ?? 0),
    },
  };
};

export const setRefundAmount = (
  refunds: ItemRefunds,
  item: RefundableItem,
  amountCents: number,
): ItemRefunds => {
  const clamped = clampCents(amountCents, item.refundableAmountCents);
  if (clamped <= 0) return without(refunds, item.orderItemId);

  const previous = refunds[item.orderItemId];
  return {
    ...refunds,
    [item.orderItemId]: {
      quantity: previous?.quantity ?? 0,
      restockQuantity: previous?.restockQuantity ?? null,
      amountCents: clamped,
    },
  };
};

export const setRestockQuantity = (
  refunds: ItemRefunds,
  item: RefundableItem,
  restockQuantity: number | null,
): ItemRefunds => {
  const previous = refunds[item.orderItemId];
  if (!previous) return refunds;

  return {
    ...refunds,
    [item.orderItemId]: {
      ...previous,
      restockQuantity:
        restockQuantity == null
          ? null
          : Math.max(0, Math.min(item.refundableQuantity, restockQuantity)),
    },
  };
};

/** Ticking an item refunds everything that is left of it. */
export const setItemSelected = (
  refunds: ItemRefunds,
  item: RefundableItem,
  selected: boolean,
): ItemRefunds =>
  selected
    ? {
        ...refunds,
        [item.orderItemId]: {
          quantity: item.refundableQuantity,
          restockQuantity: null,
          amountCents: item.refundableAmountCents,
        },
      }
    : without(refunds, item.orderItemId);

export const selectAllRemaining = (items: RefundableItem[]): ItemRefunds =>
  Object.fromEntries(
    items
      .filter((item) => item.refundableAmountCents > 0)
      .map((item) => [
        item.orderItemId,
        {
          quantity: item.refundableQuantity,
          restockQuantity: null,
          amountCents: item.refundableAmountCents,
        },
      ]),
  );

export const isAllRemainingSelected = (items: RefundableItem[], refunds: ItemRefunds) =>
  items.every(
    (item) =>
      item.refundableAmountCents <= 0 ||
      (refunds[item.orderItemId]?.quantity === item.refundableQuantity &&
        refunds[item.orderItemId]?.amountCents === item.refundableAmountCents),
  );

/** The refund lines to send: items with an amount, never above what is left. */
export const buildRefundLines = (items: RefundableItem[], refunds: ItemRefunds) =>
  items.flatMap((item) => {
    const refund = refunds[item.orderItemId];
    if (!refund || refund.amountCents <= 0) return [];
    return [
      {
        orderItemId: item.orderItemId,
        quantity: refund.quantity,
        restockQuantity: refund.restockQuantity,
        amountCents: Math.min(refund.amountCents, item.refundableAmountCents),
      },
    ];
  });

export const sumRefundCents = (lines: { amountCents: number }[]) =>
  lines.reduce((total, line) => total + line.amountCents, 0);
