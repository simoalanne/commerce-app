import { inject } from "vitest";

import { createDb } from "@/server/db/client.ts";
import { createJobQueue } from "@/server/jobs/queue.ts";

// Real ones, for integration tests. integration-setup.ts starts and closes them.
export const db = createDb(inject("databaseUrl"));
export const jobQueue = createJobQueue(inject("databaseUrl"));
