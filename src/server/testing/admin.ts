import { adminAccountTable } from "@/server/db/schema.ts";

import { db } from "./database.ts";
import { createUser } from "./factories.ts";

/** A user with an admin account, to pass as `userId` to the test clients. */
export const createAdminUser = async () => {
  const user = await createUser();
  const [admin] = await db.insert(adminAccountTable).values({ userId: user.id }).returning();
  if (!admin) throw new Error("Admin insert returned no row");
  return { userId: user.id, email: user.email, adminId: admin.id };
};
