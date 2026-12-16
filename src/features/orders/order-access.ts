import { RouteError } from "@better-rest/server";
import * as z from "zod";

import type { Viewer } from "@/server/access.ts";
import type { AppContext } from "@/server/context.ts";
import type { Env } from "@/server/env.ts";
import { signValue, verifySignedValue } from "@/server/signing.ts";

const COOKIE_NAME = "orders";
const COOKIE_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;
const MAX_ORDERS = 20;
const purpose = "order-access";

const OrderAccess = z.object({ orderIds: z.array(z.int()) });

const readCookie = (headers: Headers, name: string) =>
  headers
    .get("cookie")
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`))
    ?.slice(name.length + 1);

const readOrderIds = (secret: string, headers: Headers) =>
  verifySignedValue(secret, purpose, readCookie(headers, COOKIE_NAME), OrderAccess)?.orderIds ?? [];

/**
 * The cookie that lets this browser open its orders, with `orderId` added. It
 * is signed, so a visitor cannot add orders of others.
 */
export const grantOrderAccess = (
  env: Pick<Env, "APP_SECRET" | "PUBLIC_URL">,
  headers: Headers,
  orderId: number,
) => {
  const orderIds = [...readOrderIds(env.APP_SECRET, headers), orderId].slice(-MAX_ORDERS);
  return [
    `${COOKIE_NAME}=${signValue(env.APP_SECRET, purpose, { orderIds })}`,
    "Path=/",
    `Max-Age=${COOKIE_MAX_AGE_SECONDS}`,
    "HttpOnly",
    // Lax: the customer comes back from the payment provider with it.
    "SameSite=Lax",
    ...(env.PUBLIC_URL.startsWith("https:") ? ["Secure"] : []),
  ].join("; ");
};

/**
 * Throws unless the visitor paid for the order in this browser or is its
 * signed-in owner. Answers as if the order did not exist, so order numbers
 * cannot be probed.
 */
export const requireOrderAccess = async (
  { env, headers, db, viewer }: Pick<AppContext, "env" | "headers" | "db"> & { viewer: Viewer },
  orderId: number,
) => {
  if (readOrderIds(env.APP_SECRET, headers).includes(orderId)) return;

  const customerId = viewer.customer?.id;
  const owned =
    customerId !== undefined &&
    (await db.query.order.findFirst({
      where: { id: orderId, customerId },
      columns: { id: true },
    }));
  if (!owned) throw new RouteError("NOT_FOUND", { status: 404 });
};
