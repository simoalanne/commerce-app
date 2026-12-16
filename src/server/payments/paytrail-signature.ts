import { createHmac, timingSafeEqual } from "node:crypto";

type HmacParams = Record<string, string | number>;

/** Paytrail's signature over the sorted checkout-* parameters and the body. */
export const calculateHmac = (secret: string, params: HmacParams, body?: string) => {
  const payload = Object.keys(params)
    .filter((key) => key.startsWith("checkout-"))
    .sort()
    .map((key) => `${key}:${params[key]}`)
    .concat(body ?? "")
    .join("\n");

  return createHmac("sha256", secret).update(payload).digest("hex");
};

export const validateHmac = (params: HmacParams, signature: string, secret: string) => {
  const expected = Buffer.from(calculateHmac(secret, params));
  const actual = Buffer.from(signature);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
};
