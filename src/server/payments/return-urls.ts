/** Where a customer lands after paying: the order's status page. */
export const orderPageUrl = (publicUrl: string, orderId: number) =>
  new URL(`/orders/${orderId}`, publicUrl).toString();

/** Where a customer lands after canceling: checkout, with the cart intact. */
export const paymentCanceledUrl = (publicUrl: string) =>
  new URL("/checkout?payment=canceled", publicUrl).toString();
