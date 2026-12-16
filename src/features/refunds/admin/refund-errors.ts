// The codes the refund route sends as the message of its plain RouteError.
const refundErrorMessages = {
  ORDER_NOT_REFUNDABLE: "This order cannot be refunded.",
  REFUND_ALREADY_PENDING: "A refund is already pending for this order.",
  MISSING_PAYMENT: "This order is missing payment information.",
  NOTHING_REFUNDABLE: "There is nothing left to refund for this order.",
  DUPLICATE_REFUND_ITEM: "An item appears more than once in the refund.",
  INVALID_REFUND_TARGET: "An item in the refund does not belong to this order.",
  INVALID_REFUND_QUANTITY: "A refund quantity is more than what is left to refund.",
  INVALID_REFUND_AMOUNT: "A refund amount is more than what is left to refund.",
  INVALID_RESTOCK_QUANTITY: "A restock quantity is more than what is left to refund.",
  NOTHING_TO_REFUND: "Select at least one item to refund.",
} as const;

const isRefundErrorCode = (code: string): code is keyof typeof refundErrorMessages =>
  Object.hasOwn(refundErrorMessages, code);

export const getRefundErrorMessage = (code: string | undefined, fallback: string) =>
  code !== undefined && isRefundErrorCode(code) ? refundErrorMessages[code] : fallback;
