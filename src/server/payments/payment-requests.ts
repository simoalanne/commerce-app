import Stripe from "stripe";

import type { AppDeps } from "@/server/context.ts";

import {
  handlePaytrailPayment,
  handlePaytrailRefund,
  handlePaytrailReturn,
} from "./paytrail-callbacks.ts";
import { paytrailPaths } from "./paytrail.ts";
import { handleStripeWebhook } from "./stripe-webhook.ts";
import { handleTestPayment } from "./test-payment-page.ts";
import { testPaymentPath } from "./test-provider.ts";

/**
 * Requests whose shape a payment provider defines, so they are not better-rest
 * routes: callbacks, customers returning, and the test payment page.
 */
export const handlePaymentRequest = async (request: Request, deps: AppDeps): Promise<Response> => {
  const { payments, env } = deps;

  switch (`${request.method} ${new URL(request.url).pathname}`) {
    case `GET ${testPaymentPath}`:
    case `POST ${testPaymentPath}`:
      if (payments.TEST) return handleTestPayment(request, deps);
      break;
    case `GET ${paytrailPaths.return}`:
      if (payments.PAYTRAIL) return handlePaytrailReturn(request, deps);
      break;
    case `GET ${paytrailPaths.payment}`:
      if (payments.PAYTRAIL) return handlePaytrailPayment(request, deps);
      break;
    case `GET ${paytrailPaths.refund}`:
      if (payments.PAYTRAIL) return handlePaytrailRefund(request, deps);
      break;
    case "POST /api/payments/stripe/webhook":
      if (payments.STRIPE && env.STRIPE_SECRET_KEY) {
        return handleStripeWebhook(request, deps, new Stripe(env.STRIPE_SECRET_KEY).webhooks);
      }
      break;
  }
  return new Response("Not Found", { status: 404 });
};
