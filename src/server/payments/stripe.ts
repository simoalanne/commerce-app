import Stripe from "stripe";

import type { PaymentProvider } from "./provider.ts";

/** Not connected to the store: checkout has no page for its payment component. */
export const createStripeProvider = (secretKey: string): PaymentProvider => {
  const stripe = new Stripe(secretKey);

  return {
    createPayment: async ({ orderId, amountCents, currency, receiptEmail }) => {
      const paymentIntent = await stripe.paymentIntents.create({
        amount: amountCents,
        currency: currency.toLowerCase(),
        receipt_email: receiptEmail,
        metadata: { orderId: String(orderId) },
      });
      if (!paymentIntent.client_secret) throw new Error("STRIPE_PAYMENT_INTENT_CREATION_FAILED");

      return { paymentId: paymentIntent.id, clientSecret: paymentIntent.client_secret };
    },

    refundPayment: async () => ({
      status: "requires_manual_review",
      reason: "Refunds through Stripe are not implemented; refund in Stripe's dashboard.",
    }),
  };
};
