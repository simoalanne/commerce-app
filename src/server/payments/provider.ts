import type { Env } from "@/server/env.ts";
import { logger } from "@/server/logger.ts";

import { createPaytrailProvider } from "./paytrail.ts";
import { createStripeProvider } from "./stripe.ts";
import { createTestPaymentProvider } from "./test-provider.ts";

export type PaymentProviderName = "STRIPE" | "PAYTRAIL" | "TEST";

type CreatedPayment =
  /** The customer pays on the provider's page. */
  | { paymentId: string; redirectUrl: string }
  /** The customer pays on our page, with the provider's component. */
  | { paymentId: string; clientSecret: string };

export type RefundedPayment =
  | { status: "succeeded" | "pending"; refundId: string }
  | { status: "failed" | "requires_manual_review"; reason: string };

export type PaymentMethod = {
  id: string;
  name: string;
  imageUrl: string;
  group: { id: string; name: string } | null;
};

export type PaymentProvider = {
  createPayment: (input: {
    orderId: number;
    amountCents: number;
    /** ISO 4217. */
    currency: string;
    receiptEmail: string;
    locale: string;
  }) => Promise<CreatedPayment>;
  refundPayment: (input: {
    paymentId: string;
    amountCents: number;
    receiptEmail: string;
    refundId: number;
    refundKey: string;
  }) => Promise<RefundedPayment>;
  /** The methods the provider's page offers, to show at checkout. */
  getPaymentMethods?: () => Promise<PaymentMethod[]>;
};

export type PaymentProviders = Partial<Record<PaymentProviderName, PaymentProvider>>;

/** The enabled providers; checkout offers only these. */
export const createPaymentProviders = (env: Env): PaymentProviders => {
  const enabled = new Set(env.PAYMENT_PROVIDERS);
  // Paytrail accepts only https return addresses, so it cannot be used from
  // http://localhost.
  if (enabled.has("PAYTRAIL") && !env.PUBLIC_URL.startsWith("https:")) {
    enabled.delete("PAYTRAIL");
    logger.info("Paytrail is not offered: it needs a PUBLIC_URL with https");
  }

  return {
    ...(enabled.has("PAYTRAIL")
      ? {
          PAYTRAIL: createPaytrailProvider({
            merchantId: env.PAYTRAIL_MERCHANT_ID,
            secretKey: env.PAYTRAIL_SECRET_KEY,
            publicUrl: env.PUBLIC_URL,
          }),
        }
      : {}),
    ...(enabled.has("TEST")
      ? { TEST: createTestPaymentProvider({ publicUrl: env.PUBLIC_URL, secret: env.APP_SECRET }) }
      : {}),
    ...(enabled.has("STRIPE") && env.STRIPE_SECRET_KEY
      ? { STRIPE: createStripeProvider(env.STRIPE_SECRET_KEY) }
      : {}),
  };
};

/** For orders already placed with a provider, which must still be enabled. */
export const getPaymentProvider = (providers: PaymentProviders, name: PaymentProviderName) => {
  const provider = providers[name];
  if (!provider) throw new Error(`Payment provider ${name} is not enabled`);
  return provider;
};
