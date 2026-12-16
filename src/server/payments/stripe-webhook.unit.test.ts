import type Stripe from "stripe";

import { reconcilePayment } from "@/features/checkout/payment-reconciliation.ts";
import { createTestContext } from "@/server/testing/test-context.ts";

import { handleStripeWebhook } from "./stripe-webhook.ts";

vi.mock("@/features/checkout/payment-reconciliation.ts", () => ({
  reconcilePayment: vi.fn(async () => "paid"),
}));

const deps = createTestContext();
const payload = JSON.stringify({ id: "evt_test" });

const request = () =>
  new Request("http://localhost/api/payments/stripe/webhook", {
    method: "POST",
    headers: { "stripe-signature": "sig_test" },
    body: payload,
  });

// Only the one method the handler uses; the cast is the stub boundary.
const webhooks = (constructEventAsync: (body: string, signature: string) => Promise<unknown>) =>
  ({ constructEventAsync }) as unknown as Stripe["webhooks"];

beforeEach(() => vi.mocked(reconcilePayment).mockClear());

describe("Stripe webhook", () => {
  it("verifies the raw body and settles a succeeded payment", async () => {
    const construct = vi.fn(async () => ({
      type: "payment_intent.succeeded",
      data: { object: { id: "pi_1", metadata: { orderId: "7" } } },
    }));

    const response = await handleStripeWebhook(request(), deps, webhooks(construct));

    expect(response.status).toBe(200);
    expect(construct).toHaveBeenCalledWith(payload, "sig_test", expect.any(String));
    expect(reconcilePayment).toHaveBeenCalledWith(
      { provider: "STRIPE", orderId: 7, paymentId: "pi_1", result: "paid" },
      deps,
    );
  });

  it("rejects an invalid signature", async () => {
    const response = await handleStripeWebhook(
      request(),
      deps,
      webhooks(async () => {
        throw new Error("invalid signature");
      }),
    );

    expect(response.status).toBe(400);
    expect(reconcilePayment).not.toHaveBeenCalled();
  });
});
