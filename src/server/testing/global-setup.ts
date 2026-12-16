import { PostgreSqlContainer, type StartedPostgreSqlContainer } from "@testcontainers/postgresql";
import type { TestProject } from "vitest/node";

import { createJobQueue } from "@/server/jobs/queue.ts";

import { pushSchema } from "../../../scripts/push-schema.ts";

declare module "vitest" {
  export interface ProvidedContext {
    databaseUrl: string;
  }
}

let container: StartedPostgreSqlContainer | undefined;

// Each run gets a fresh database: the current schema, and pg-boss's schema and
// queues from starting the queue once.
export const setup = async (project: TestProject) => {
  container = await new PostgreSqlContainer("postgres:18-alpine").start();
  const databaseUrl = container.getConnectionUri();

  await pushSchema(databaseUrl, { force: true });
  const jobQueue = createJobQueue(databaseUrl);
  await jobQueue.start();
  await jobQueue.stop();

  project.provide("databaseUrl", databaseUrl);
};

export const teardown = async () => {
  await container?.stop();
};
