import { randomUUID } from "node:crypto";

import * as z from "zod";

import { logger } from "@/server/logger.ts";

import { createPaytrailPaymentMethods } from "./paytrail-payment-methods.ts";
import { paytrailRequest } from "./paytrail-request.ts";
import type { PaymentProvider, RefundedPayment } from "./provider.ts";

export const paytrailPaths = {
  /** Where the customer's browser returns. */
  return: "/api/payments/paytrail/return",
  /** Paytrail's server-to-server callbacks. */
  payment: "/api/payments/paytrail/payment",
  refund: "/api/payments/paytrail/refund",
};

const CreatePaymentResponse = z.object({ transactionId: z.string(), href: z.url() });
const RefundResponse = z.object({ transactionId: z.string(), status: z.string() });

// The payment definitely was not refunded. Anything else is unclear and needs a
// person, since retrying could refund twice.
const isConclusiveRejection = (status: number) =>
  status === 400 || status === 404 || status === 422;

// Paytrail's checkout languages.
const checkoutLanguage = (locale: string) => ({ fi: "FI", sv: "SV" })[locale] ?? "EN";

export const createPaytrailProvider = ({
  merchantId,
  secretKey,
  publicUrl,
}: {
  merchantId: number;
  secretKey: string;
  publicUrl: string;
}): PaymentProvider => {
  const credentials = { merchantId, secretKey };
  const url = (path: string) => new URL(path, publicUrl).toString();
  const both = (path: string) => ({ success: url(path), cancel: url(path) });

  return {
    getPaymentMethods: createPaytrailPaymentMethods(credentials),

    createPayment: async ({ orderId, amountCents, currency, receiptEmail, locale }) => {
      const response = await paytrailRequest(credentials, {
        method: "POST",
        path: "/payments",
        body: {
          stamp: randomUUID(),
          reference: String(orderId),
          amount: amountCents,
          currency,
          language: checkoutLanguage(locale),
          customer: { email: receiptEmail },
          redirectUrls: both(paytrailPaths.return),
          callbackUrls: both(paytrailPaths.payment),
        },
      });

      const body = await response.text();
      const payment = response.ok ? CreatePaymentResponse.safeParse(JSON.parse(body)) : null;
      if (!payment?.success) {
        logger.error("Paytrail did not create the payment", {
          tag: "paytrail",
          status: response.status,
          body,
        });
        throw new Error("PAYTRAIL_PAYMENT_CREATION_FAILED");
      }

      return { paymentId: payment.data.transactionId, redirectUrl: payment.data.href };
    },

    refundPayment: async ({
      paymentId,
      amountCents,
      receiptEmail,
      refundId,
      refundKey,
    }): Promise<RefundedPayment> => {
      const unclear = (reason: string, details: Record<string, unknown> = {}): RefundedPayment => {
        logger.error(`Paytrail refund needs manual review: ${reason}`, {
          tag: "paytrail-refund",
          paymentId,
          refundId,
          ...details,
        });
        return { status: "requires_manual_review", reason };
      };

      try {
        const response = await paytrailRequest(credentials, {
          method: "POST",
          path: `/payments/${paymentId}/refund`,
          transactionId: paymentId,
          body: {
            amount: amountCents,
            email: receiptEmail,
            refundStamp: refundKey,
            refundReference: String(refundId),
            callbackUrls: both(paytrailPaths.refund),
          },
        });
        const body = await response.text();

        if (!response.ok) {
          if (!isConclusiveRejection(response.status)) return unclear(body);
          logger.error("Paytrail rejected the refund", {
            tag: "paytrail-refund",
            paymentId,
            refundId,
            status: response.status,
            body,
          });
          return { status: "failed", reason: body };
        }

        const refund = RefundResponse.safeParse(JSON.parse(body));
        if (!refund.success) return unclear(body);

        switch (refund.data.status) {
          case "ok":
            return { status: "succeeded", refundId: refund.data.transactionId };
          case "pending":
          case "delayed":
            return { status: "pending", refundId: refund.data.transactionId };
          case "fail":
            return { status: "failed", reason: body };
          default:
            return unclear(body);
        }
      } catch (error) {
        return unclear(error instanceof Error ? error.message : String(error));
      }
    },
  };
};
