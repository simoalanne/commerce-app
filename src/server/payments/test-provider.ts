import { randomUUID } from "node:crypto";

import * as z from "zod";

import { signValue, verifySignedValue } from "@/server/signing.ts";

import type { PaymentProvider } from "./provider.ts";

export const testPaymentPath = "/api/payments/test";

const purpose = "test-payment";

const TestPayment = z.object({
  orderId: z.int(),
  paymentId: z.string(),
  amountCents: z.int(),
  currency: z.string(),
});

type TestPayment = z.output<typeof TestPayment>;

/** The payment in a test payment link, or null if this server did not sign it. */
export const readTestPayment = (secret: string, signed: string | null): TestPayment | null =>
  verifySignedValue(secret, purpose, signed, TestPayment);

/**
 * A payment provider that works offline. Its page (test-payment-page.ts) is
 * ours, and settles orders through the same reconciliation as a real provider's
 * callback. The link is signed, so it settles only the order it was made for.
 */
export const createTestPaymentProvider = ({
  publicUrl,
  secret,
}: {
  publicUrl: string;
  secret: string;
}): PaymentProvider => ({
  createPayment: async ({ orderId, amountCents, currency }) => {
    const paymentId = `test_${randomUUID()}`;
    const redirectUrl = new URL(testPaymentPath, publicUrl);
    const payment: TestPayment = { orderId, paymentId, amountCents, currency };
    redirectUrl.searchParams.set("payment", signValue(secret, purpose, payment));

    return { paymentId, redirectUrl: redirectUrl.toString() };
  },

  refundPayment: async () => ({ status: "succeeded", refundId: `test_refund_${randomUUID()}` }),
});
