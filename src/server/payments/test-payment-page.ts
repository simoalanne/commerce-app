import { reconcilePayment } from "@/features/checkout/payment-reconciliation.ts";
import { expirePendingOrder } from "@/features/orders/expire-pending-order.job.ts";
import { formatMoney } from "@/lib/money.ts";
import type { AppDeps } from "@/server/context.ts";

import { orderPageUrl, paymentCanceledUrl } from "./return-urls.ts";
import { readTestPayment, testPaymentPath } from "./test-provider.ts";

const escapeHtml = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] ?? char,
  );

type Scenario = { id: string; label: string; description: string };

const choices: Scenario[] = [
  {
    id: "pay",
    label: "Pay",
    description: "The payment succeeds and the order becomes paid.",
  },
  {
    id: "cancel",
    label: "Cancel",
    description: "The order expires and its stock is released.",
  },
];

/** What a provider may also do, to try how the order is settled then. */
const testScenarios: Scenario[] = [
  {
    id: "pay-twice",
    label: "Pay, reported twice",
    description:
      "Providers may repeat a callback. The second one is ignored: stock is taken once and one confirmation is sent.",
  },
  {
    id: "pay-late",
    label: "Pay after the order expired",
    description:
      "The reservation runs out first, then the money arrives. The order is recovered as paid, and any stock sold meanwhile is recorded as a shortfall.",
  },
];

const renderForms = (signed: string, scenarios: Scenario[]) =>
  scenarios
    .map(
      ({ id, label, description }) =>
        `<form method="post" action="${testPaymentPath}?payment=${encodeURIComponent(signed)}&amp;scenario=${id}">
<button>${label}</button><p><small>${description}</small></p></form>`,
    )
    .join("\n");

// Plain HTML outside the app, since it stands in for an external page.
const renderPage = (signed: string, orderId: number, amount: string) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="data:,">
<meta name="robots" content="noindex"><title>Test payment</title>
<style>
body{font-family:system-ui,sans-serif;line-height:1.5;max-width:32rem;margin:3rem auto;padding:0 1rem;color:#171717}
h1{margin-bottom:0}h2{font-size:1rem;margin:2rem 0 .75rem}form{border-top:1px solid #e5e5e5;padding:1rem 0}p{margin:.25rem 0}
button{font:inherit;font-weight:600;padding:.6rem 1.2rem;border-radius:.5rem;border:1px solid #171717;background:#fff;cursor:pointer}
form:first-of-type button{background:#171717;color:#fff}small{color:#525252}
</style></head>
<body>
<h1>Test payment</h1>
<p>Order ${orderId}: <strong>${escapeHtml(amount)}</strong></p>
<p><small>This page stands in for a payment provider. No money moves.</small></p>
${renderForms(signed, choices)}
<h2>For testing</h2>
${renderForms(signed, testScenarios)}
</body></html>`;

/** Shows the test payment page (GET) and settles the order as chosen (POST). */
export const handleTestPayment = async (request: Request, deps: AppDeps) => {
  const query = new URL(request.url).searchParams;
  const signed = query.get("payment");
  const payment = readTestPayment(deps.env.APP_SECRET, signed);
  if (!payment || !signed) return new Response("Invalid payment link", { status: 400 });

  const { orderId, paymentId, amountCents, currency } = payment;

  if (request.method !== "POST") {
    return new Response(renderPage(signed, orderId, formatMoney(amountCents, currency)), {
      headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" },
    });
  }

  const report = (result: "paid" | "canceled") =>
    reconcilePayment({ provider: "TEST", orderId, paymentId, result }, deps);

  switch (query.get("scenario")) {
    case "pay":
      await report("paid");
      break;
    case "pay-twice":
      await report("paid");
      await report("paid");
      break;
    case "pay-late":
      await expirePendingOrder({ orderId }, deps);
      await report("paid");
      break;
    case "cancel":
      await report("canceled");
      return Response.redirect(paymentCanceledUrl(deps.env.PUBLIC_URL), 303);
    default:
      return new Response("Unknown scenario", { status: 400 });
  }
  return Response.redirect(orderPageUrl(deps.env.PUBLIC_URL, orderId), 303);
};
