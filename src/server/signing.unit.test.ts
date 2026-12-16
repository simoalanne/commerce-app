import * as z from "zod";

import { signValue, verifySignedValue } from "./signing.ts";

const schema = z.object({ orderId: z.int() });
const signed = signValue("secret", "order", { orderId: 1 });

describe("signed values", () => {
  it("round-trips a value", () => {
    expect(verifySignedValue("secret", "order", signed, schema)).toEqual({ orderId: 1 });
  });

  it("rejects another secret, purpose, payload or shape", () => {
    const [, signature] = signed.split(".");
    const forged = `${Buffer.from('{"orderId":2}').toString("base64url")}.${signature}`;

    expect(verifySignedValue("other", "order", signed, schema)).toBeNull();
    expect(verifySignedValue("secret", "payment", signed, schema)).toBeNull();
    expect(verifySignedValue("secret", "order", forged, schema)).toBeNull();
    expect(verifySignedValue("secret", "order", signed, z.object({ other: z.int() }))).toBeNull();
    expect(verifySignedValue("secret", "order", "garbage", schema)).toBeNull();
    expect(verifySignedValue("secret", "order", undefined, schema)).toBeNull();
  });
});
