import { eq } from "drizzle-orm";

import { tagTable } from "@/server/db/schema.ts";
import { createAdminUser } from "@/server/testing/admin.ts";
import { db } from "@/server/testing/database.ts";
import { createAdminClient } from "@/server/testing/test-client.ts";

describe("admin action log", () => {
  it("logs an admin write with its outcome, and a failed one after rollback", async () => {
    const { userId, email, adminId } = await createAdminUser();
    const client = createAdminClient({ userId });

    const { body: created } = await client.tags.create({
      body: { name: "Logged", color: "#22c55e" },
    });
    await client.tags
      .update({ params: { id: 0x7fffffff }, body: { name: "x", color: "#000000" } })
      .catch(() => {});
    await db.delete(tagTable).where(eq(tagTable.id, created.id));

    const { body: logs } = await client.adminActionLogs.getAll();

    expect(logs.filter((log) => log.adminAccountId === adminId)).toMatchObject([
      {
        adminEmail: email,
        route: "PUT /api/admin/tags/:id",
        params: { id: 0x7fffffff },
        status: 404,
        result: { code: "NOT_FOUND" },
      },
      {
        adminEmail: email,
        route: "POST /api/admin/tags",
        body: { name: "Logged", color: "#22c55e" },
        status: 200,
        result: { id: created.id },
      },
    ]);
  });
});
