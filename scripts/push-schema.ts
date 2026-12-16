import { fileURLToPath } from "node:url";

import { sql } from "drizzle-orm";

import { createDb } from "@/server/db/client.ts";

/**
 * Brings the database to the current schema. With `force` it does not ask
 * before changes that lose data, such as a dropped column.
 */
export const pushSchema = async (databaseUrl: string, { force }: { force: boolean }) => {
  const db = createDb(databaseUrl);
  // Search uses it, and drizzle-kit push does not create extensions.
  await db.execute(sql`CREATE EXTENSION IF NOT EXISTS pg_trgm`);
  await db.$client.end();

  const { exitCode, stdout, stderr } = Bun.spawnSync(
    [process.execPath, "--bun", "drizzle-kit", "push", ...(force ? ["--force"] : [])],
    {
      cwd: fileURLToPath(new URL("..", import.meta.url)),
      env: { ...process.env, DATABASE_URL: databaseUrl },
      // It may ask questions, unless forced.
      stdio: force ? ["ignore", "pipe", "pipe"] : ["inherit", "inherit", "inherit"],
    },
  );
  if (exitCode !== 0) {
    throw new Error(
      `drizzle-kit push failed\n${stdout?.toString() ?? ""}${stderr?.toString() ?? ""}`,
    );
  }
};
