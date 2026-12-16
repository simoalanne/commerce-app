import type { Db } from "@/server/db/client.ts";
import { customerAccountTable } from "@/server/db/schema.ts";

import { Forbidden, Unauthorized } from "./errors.ts";

/**
 * Who may call a route, set as `meta.access`. A route without it requires an
 * admin, so forgetting it never exposes one.
 *
 * - `PUBLIC`: anyone; the session is not looked up.
 * - `OPTIONAL_CUSTOMER`: anyone; `viewer.customer` is set when signed in.
 * - `CUSTOMER`: any signed-in user.
 * - `ADMIN`: a signed-in user with an admin account.
 */
export type AccessLevel = "PUBLIC" | "OPTIONAL_CUSTOMER" | "CUSTOMER" | "ADMIN";

/** Where sessions come from: Better Auth, or a stub in tests. */
export type SessionReader = {
  getUserId: (headers: Headers) => Promise<string | null>;
};

type Customer = { id: number; userId: string };
type Admin = { id: number; userId: string };

/** The caller, in the role the route asks for. */
export type Viewer = { customer: Customer | null; admin: Admin | null };

type AccessDependencies = { headers: Headers; db: Db; auth: SessionReader };

// Every user can be a customer. The account is created on first use.
const getOrCreateCustomer = async (db: Db, userId: string): Promise<Customer> => {
  const find = () =>
    db.query.customerAccount.findFirst({ where: { userId }, columns: { id: true, userId: true } });

  const existing = await find();
  if (existing) return existing;

  await db.insert(customerAccountTable).values({ userId }).onConflictDoNothing();
  const created = await find();
  if (!created) throw new Error(`Customer account of user ${userId} could not be created`);
  return created;
};

/** Checks the caller against the route's access level. */
export const resolveViewer = async (
  { headers, db, auth }: AccessDependencies,
  access: AccessLevel,
): Promise<Viewer> => {
  if (access === "PUBLIC") return { customer: null, admin: null };

  const userId = await auth.getUserId(headers);
  if (!userId) {
    if (access === "OPTIONAL_CUSTOMER") return { customer: null, admin: null };
    throw new Unauthorized();
  }

  if (access === "ADMIN") {
    const admin = await db.query.adminAccount.findFirst({
      where: { userId },
      columns: { id: true, userId: true },
    });
    if (!admin) throw new Forbidden();
    return { customer: null, admin };
  }

  return { customer: await getOrCreateCustomer(db, userId), admin: null };
};
