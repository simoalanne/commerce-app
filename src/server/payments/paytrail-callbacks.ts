import { reconcilePayment } from "@/features/checkout/payment-reconciliation.ts";
import { reconcileRefund } from "@/features/refunds/refund-reconciliation.ts";
import type { AppDeps } from "@/server/context.ts";
import { logger } from "@/server/logger.ts";

import { validateHmac } from "./paytrail-signature.ts";
import { orderPageUrl, paymentCanceledUrl } from "./return-urls.ts";

const provider = "PAYTRAIL" as const;

/** The query of a request that Paytrail signed, or null. */
const readSignedQuery = (request: Request, secretKey: string) => {
  const query = Object.fromEntries(new URL(request.url).searchParams);
  if (query.signature && validateHmac(query, query.signature, secretKey)) return query;

  logger.warn("Rejected a Paytrail request without a valid signature", { tag: "paytrail" });
  return null;
};

const unauthorized = () => new Response("Unauthorized", { status: 401 });

// "ok" and "fail" are final. "new", "pending" and "delayed" are followed by
// another callback.
const settlePayment = async (query: Record<string, string>, deps: AppDeps) => {
  const orderId = Number(query["checkout-reference"]);
  const paymentId = query["checkout-transaction-id"] ?? null;
  const status = query["checkout-status"];

  if (Number.isInteger(orderId) && (status === "ok" || status === "fail")) {
    await reconcilePayment(
      { provider, orderId, paymentId, result: status === "ok" ? "paid" : "canceled" },
      deps,
    );
  }
  return { orderId, status };
};

/** Paytrail's server tells how a payment ended. */
export const handlePaytrailPayment = async (request: Request, deps: AppDeps) => {
  const query = readSignedQuery(request, deps.env.PAYTRAIL_SECRET_KEY);
  if (!query) return unauthorized();

  await settlePayment(query, deps);
  return new Response("OK");
};

/**
 * The customer's browser returns from Paytrail, with the same signed
 * parameters as the callback. Settling here too means the order is up to date
 * when its page opens, and that payments work where Paytrail's server cannot
 * reach us, such as on localhost.
 */
export const handlePaytrailReturn = async (request: Request, deps: AppDeps) => {
  const query = readSignedQuery(request, deps.env.PAYTRAIL_SECRET_KEY);
  if (!query) return unauthorized();

  const { orderId, status } = await settlePayment(query, deps);
  return Response.redirect(
    status === "fail"
      ? paymentCanceledUrl(deps.env.PUBLIC_URL)
      : orderPageUrl(deps.env.PUBLIC_URL, orderId),
    303,
  );
};

/** Paytrail's server tells how a refund ended. */
export const handlePaytrailRefund = async (request: Request, deps: AppDeps) => {
  const query = readSignedQuery(request, deps.env.PAYTRAIL_SECRET_KEY);
  if (!query) return unauthorized();

  const status = query["checkout-status"];
  const refundId = Number(query["checkout-reference"]);
  const amountCents = Number(query["checkout-amount"]);
  if ((status === "ok" || status === "fail") && Number.isInteger(amountCents)) {
    await reconcileRefund(
      {
        provider,
        refundId: Number.isInteger(refundId) ? refundId : null,
        refundKey: query["checkout-stamp"] ?? null,
        providerRefundId: query["checkout-transaction-id"] ?? null,
        amountCents,
        result: status === "ok" ? "succeeded" : "failed",
      },
      deps,
    );
  }
  return new Response("OK");
};
