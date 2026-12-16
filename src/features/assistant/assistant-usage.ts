import { sql } from "drizzle-orm";

import type { Db } from "@/server/db/client.ts";
import { assistantUsageTable } from "@/server/db/schema.ts";

const currentMonth = () => new Date().toISOString().slice(0, 7);

export const getUsedTokens = async (db: Db) => {
  const usage = await db.query.assistantUsage.findFirst({ where: { month: currentMonth() } });
  return usage?.tokens ?? 0;
};

export const addUsedTokens = async (db: Db, tokens: number) => {
  await db
    .insert(assistantUsageTable)
    .values({ month: currentMonth(), tokens })
    .onConflictDoUpdate({
      target: assistantUsageTable.month,
      set: { tokens: sql`${assistantUsageTable.tokens} + ${tokens}` },
    });
};
