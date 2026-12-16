import * as z from "zod";

import { type CheckoutFormValues, CheckoutFormSchema } from "./checkout-form.ts";

// What this tab remembers between leaving for the payment page and coming back.
const STORAGE_KEY = "started-payment";

const StartedPayment = z.object({
  orderId: z.int(),
  /** Null once canceled: the order has expired, so paying needs a new one. */
  redirectUrl: z.string().nullable(),
  /** The request as JSON: the same one can continue the same payment. */
  request: z.string(),
  startedAt: z.int(),
  form: CheckoutFormSchema,
  promoCode: z.string().nullable(),
});

type StartedPayment = z.output<typeof StartedPayment>;

export const readStartedPayment = (): StartedPayment | null => {
  const stored = sessionStorage.getItem(STORAGE_KEY);
  if (!stored) return null;
  try {
    return StartedPayment.parse(JSON.parse(stored));
  } catch {
    return null;
  }
};

export const rememberStartedPayment = (payment: {
  orderId: number;
  redirectUrl: string;
  request: string;
  form: CheckoutFormValues;
  promoCode: string | null;
}) => sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...payment, startedAt: Date.now() }));

/** Keeps the form, but makes sure the canceled order is not paid. */
export const cancelStartedPayment = () => {
  const payment = readStartedPayment();
  if (!payment) return;
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ ...payment, redirectUrl: null }));
};

export const forgetStartedPayment = () => sessionStorage.removeItem(STORAGE_KEY);

/**
 * The payment page of an unfinished payment for exactly this request. Going
 * back and paying again would otherwise reserve the same items twice.
 */
export const findContinuablePayment = (request: string, expiryMinutes: number) => {
  const payment = readStartedPayment();
  if (payment?.request !== request) return null;

  // A minute less, so that there is time to pay.
  const expiresAt = payment.startedAt + (expiryMinutes - 1) * 60_000;
  return Date.now() < expiresAt ? payment.redirectUrl : null;
};
