import type Stripe from "stripe";

import { reconcilePayment } from "@/features/checkout/payment-reconciliation.ts";
import type { AppDeps } from "@/server/context.ts";

export const handleStripeWebhook = async (
  request: Request,
  deps: AppDeps,
  webhooks: Pick<Stripe["webhooks"], "constructEventAsync">,
) => {
  let event: Stripe.Event;
  try {
    // The signature is computed over the raw body, so it is read as text.
    event = await webhooks.constructEventAsync(
      await request.text(),
      request.headers.get("stripe-signature") ?? "",
      deps.env.STRIPE_WEBHOOK_SECRET ?? "",
    );
  } catch {
    return new Response("Invalid signature", { status: 400 });
  }

  if (event.type === "payment_intent.succeeded") {
    const { id, metadata } = event.data.object;
    await reconcilePayment(
      { provider: "STRIPE", orderId: Number(metadata.orderId), paymentId: id, result: "paid" },
      deps,
    );
  }
  return new Response("OK");
};
