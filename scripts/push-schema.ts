import { fileURLToPath } from "node:url";

import { sql } from "drizzle-orm";

import { createDb } from "@/server/db/client.ts";

/** Brings the database to the current schema, without asking. */
export const pushSchema = async (databaseUrl: string) => {
  const db = createDb(databaseUrl);
  // Search uses it, and drizzle-kit push does not create extensions.
  await db.execute(sql`CREATE EXTENSION IF NOT EXISTS pg_trgm`);
  await db.$client.end();

  const push = Bun.spawnSync(["bun", "--bun", "drizzle-kit", "push", "--force"], {
    cwd: fileURLToPath(new URL("..", import.meta.url)),
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdout: "pipe",
    stderr: "pipe",
  });
  if (!push.success) {
    throw new Error(`drizzle-kit push failed:\n${push.stdout.toString()}${push.stderr.toString()}`);
  }
};
