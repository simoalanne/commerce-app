import { createHmac, timingSafeEqual } from "node:crypto";

import type * as z from "zod";

// The purpose is part of the signature, so a value signed for one thing is not
// accepted for another.
const signatureOf = (secret: string, purpose: string, encoded: string) =>
  createHmac("sha256", secret).update(`${purpose}.${encoded}`).digest("base64url");

/** Serializes a value with a signature only this server can make. Not encrypted. */
export const signValue = (secret: string, purpose: string, value: unknown) => {
  const encoded = Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${encoded}.${signatureOf(secret, purpose, encoded)}`;
};

/** The signed value, or null when the signature or shape is wrong. */
export const verifySignedValue = <TSchema extends z.ZodType>(
  secret: string,
  purpose: string,
  signed: string | null | undefined,
  schema: TSchema,
): z.output<TSchema> | null => {
  const [encoded, signature] = signed?.split(".") ?? [];
  if (!encoded || !signature) return null;

  const expected = Buffer.from(signatureOf(secret, purpose, encoded));
  const actual = Buffer.from(signature);
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;

  const result = schema.safeParse(JSON.parse(Buffer.from(encoded, "base64url").toString()));
  return result.success ? result.data : null;
};
