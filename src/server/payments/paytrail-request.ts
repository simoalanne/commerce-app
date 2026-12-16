import { randomUUID } from "node:crypto";

import { calculateHmac } from "./paytrail-signature.ts";

export type PaytrailCredentials = { merchantId: number; secretKey: string };

/** Sends a signed request to Paytrail's API. */
export const paytrailRequest = (
  { merchantId, secretKey }: PaytrailCredentials,
  {
    method,
    path,
    body,
    transactionId,
  }: { method: "GET" | "POST"; path: string; body?: unknown; transactionId?: string },
) => {
  const serializedBody = body === undefined ? undefined : JSON.stringify(body);
  const signed = {
    "checkout-account": String(merchantId),
    "checkout-algorithm": "sha256",
    "checkout-method": method,
    "checkout-nonce": randomUUID(),
    "checkout-timestamp": new Date().toISOString(),
    ...(transactionId ? { "checkout-transaction-id": transactionId } : {}),
  };

  return fetch(new URL(path, "https://services.paytrail.com"), {
    method,
    headers: {
      ...signed,
      signature: calculateHmac(secretKey, signed, serializedBody),
      "platform-name": "commerce-app",
      ...(serializedBody ? { "content-type": "application/json" } : {}),
    },
    body: serializedBody,
    signal: AbortSignal.timeout(15_000),
  });
};
