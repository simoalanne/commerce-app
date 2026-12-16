import { reconcilePayment } from "@/features/checkout/payment-reconciliation.ts";
import { createTestContext, testEnv } from "@/server/testing/test-context.ts";

import { handlePaytrailPayment, handlePaytrailReturn } from "./paytrail-callbacks.ts";
import { calculateHmac } from "./paytrail-signature.ts";

vi.mock("@/features/checkout/payment-reconciliation.ts", () => ({
  reconcilePayment: vi.fn(async () => "paid"),
}));

const deps = createTestContext();

const request = (query: Record<string, string>) =>
  new Request(`http://localhost/api/payments/paytrail/payment?${new URLSearchParams(query)}`);

const signed = (query: Record<string, string>) =>
  request({ ...query, signature: calculateHmac(testEnv.PAYTRAIL_SECRET_KEY, query) });

const payment = (status: string) => ({
  "checkout-account": "375917",
  "checkout-status": status,
  "checkout-reference": "123",
  "checkout-transaction-id": "pt_123",
});

beforeEach(() => vi.mocked(reconcilePayment).mockClear());

describe("Paytrail payment callback", () => {
  it("rejects requests without a valid signature", async () => {
    const unsigned = await handlePaytrailPayment(request(payment("ok")), deps);
    const forged = await handlePaytrailPayment(
      request({ ...payment("ok"), signature: "0".repeat(64) }),
      deps,
    );

    expect([unsigned.status, forged.status]).toEqual([401, 401]);
    expect(reconcilePayment).not.toHaveBeenCalled();
  });

  it("rejects a signed request whose parameters were changed", async () => {
    const url = new URL(signed(payment("fail")).url);
    url.searchParams.set("checkout-status", "ok");

    expect((await handlePaytrailPayment(new Request(url), deps)).status).toBe(401);
  });

  it.each([
    ["ok", "paid"],
    ["fail", "canceled"],
  ])("settles a signed %s callback as %s", async (status, result) => {
    const response = await handlePaytrailPayment(signed(payment(status)), deps);

    expect(response.status).toBe(200);
    expect(reconcilePayment).toHaveBeenCalledExactlyOnceWith(
      { provider: "PAYTRAIL", orderId: 123, paymentId: "pt_123", result },
      deps,
    );
  });

  it("waits for the final callback of a pending payment", async () => {
    const response = await handlePaytrailPayment(signed(payment("pending")), deps);

    expect(response.status).toBe(200);
    expect(reconcilePayment).not.toHaveBeenCalled();
  });
});

describe("Paytrail customer return", () => {
  it("settles the payment, then opens the order", async () => {
    const response = await handlePaytrailReturn(signed(payment("ok")), deps);

    expect(reconcilePayment).toHaveBeenCalledOnce();
    expect(response.headers.get("location")).toBe("http://localhost:3000/orders/123");
  });

  it("goes back to checkout after a cancellation", async () => {
    const response = await handlePaytrailReturn(signed(payment("fail")), deps);

    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/checkout?payment=canceled",
    );
  });

  it("does not redirect or settle without a valid signature", async () => {
    const response = await handlePaytrailReturn(request(payment("ok")), deps);

    expect(response.status).toBe(401);
    expect(reconcilePayment).not.toHaveBeenCalled();
  });
});
