import { execFileSync } from "node:child_process";

import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import type { TestProject } from "vitest/node";

declare module "vitest" {
  export interface ProvidedContext {
    databaseUrl: string;
  }
}

let container: StartedPostgreSqlContainer | undefined;

// Each run gets a fresh database: the current schema from drizzle-kit push,
// pg-boss's schema and queues from starting the queue once.
export const setup = async (project: TestProject) => {
  container = await new PostgreSqlContainer("postgres:18-alpine").start();
  const databaseUrl = container.getConnectionUri();

  // Search uses pg_trgm, which drizzle-kit push does not create.
  await container.exec([
    "psql",
    "-U",
    container.getUsername(),
    "-d",
    container.getDatabase(),
    "-c",
    "CREATE EXTENSION pg_trgm",
  ]);
  execFileSync("pnpm", ["exec", "drizzle-kit", "push", "--force"], {
    cwd: new URL("../..", import.meta.url),
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: "pipe",
  });

  process.env.DATABASE_URL = databaseUrl;
  const { jobQueue } = await import("#src/jobs/queue.ts");
  await jobQueue.start();
  await jobQueue.stop();

  project.provide("databaseUrl", databaseUrl);
};

export const teardown = async () => {
  await container?.stop();
};
