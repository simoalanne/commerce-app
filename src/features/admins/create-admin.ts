import { eq } from "drizzle-orm";

import type { Auth } from "@/server/auth.ts";
import type { Db } from "@/server/db/client.ts";
import { adminAccountTable, userTable } from "@/server/db/schema.ts";

/** Creates a user who can sign in, or sets an existing one's password. */
const setUser = async (
  auth: Auth,
  db: Db,
  { email, password, name }: { email: string; password: string; name: string },
) => {
  const { internalAdapter, password: passwords } = await auth.$context;
  const hash = await passwords.hash(password);

  const existing = await db.query.user.findFirst({ where: { email }, columns: { id: true } });
  if (existing) {
    await internalAdapter.updatePassword(existing.id, hash);
    return existing.id;
  }

  const user = await internalAdapter.createUser(
    { email, name, emailVerified: true },
    { method: "admin" },
  );
  await internalAdapter.linkAccount({
    userId: user.id,
    accountId: user.id,
    providerId: "credential",
    password: hash,
  });
  return user.id;
};

/** Creates an admin. Running it again for the same email resets the password. */
export const createAdmin = async (
  { auth, db }: { auth: Auth; db: Db },
  input: { email: string; password: string; name: string },
) => {
  const email = input.email.trim().toLowerCase();
  const userId = await setUser(auth, db, { ...input, email });
  await db.insert(adminAccountTable).values({ userId }).onConflictDoNothing();
  await db.update(userTable).set({ name: input.name }).where(eq(userTable.id, userId));
};
