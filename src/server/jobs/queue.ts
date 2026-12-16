import { sql } from "drizzle-orm";
import { fromDrizzle, PgBoss, type SendOptions } from "pg-boss";

import type { AppDeps } from "@/server/context.ts";
import type { Db } from "@/server/db/client.ts";
import { logger } from "@/server/logger.ts";

import type { jobHandlers } from "./handlers.ts";
import { type JobPayload, jobPayloads, type JobType } from "./payloads.ts";

type EnqueueJobParams<T extends JobType> = {
  type: T;
  payload: JobPayload<T>;
  /** pg-boss's send options, such as `startAfter` and `retryLimit`. */
  options?: Omit<SendOptions, "db">;
};

export type EnqueueJob = <T extends JobType>(params: EnqueueJobParams<T>) => Promise<void>;

export type JobQueue = {
  /**
   * Writes the job through `db`. Given a transaction, the job exists only if
   * the transaction commits.
   */
  enqueue: <T extends JobType>(db: Db, params: EnqueueJobParams<T>) => Promise<void>;
  /** Connects, installing or migrating pg-boss's schema and the queues. */
  start: () => Promise<void>;
  /** Runs the job handlers in this process. */
  work: (handlers: typeof jobHandlers, deps: AppDeps) => Promise<void>;
  /** Enqueues a job without payload on a cron schedule, or stops doing it. */
  schedule: (type: "resetDemo", cron: string | null) => Promise<void>;
  stop: () => Promise<void>;
};

const MINUTE_SECONDS = 60;

// Most jobs succeed on the first attempt, and the rare failure is unlikely to
// clear up immediately, so retries start late: about 5 minutes, then about 10.
const queueOptions = {
  retryLimit: 2,
  retryDelay: 5 * MINUTE_SECONDS,
  retryBackoff: true,
  retryDelayMax: 60 * MINUTE_SECONDS,
};

const jobTypes = Object.keys(jobPayloads) as JobType[];

export const createJobQueue = (connectionString: string): JobQueue => {
  const boss = new PgBoss({ connectionString });

  boss.on("error", (error) => {
    logger.error("Job queue error", { tag: "job-queue", error: error.stack ?? error.message });
  });

  const workOn = <T extends JobType>(type: T, handlers: typeof jobHandlers, deps: AppDeps) =>
    boss.work(type, async ([job]) => {
      if (!job) return;
      try {
        // The schema and the handler are of the same job type, which
        // TypeScript cannot relate through the JobType union.
        const handler = handlers[type] as (payload: unknown, deps: AppDeps) => Promise<void>;
        await handler(jobPayloads[type].parse(job.data), deps);
      } catch (error) {
        logger.error("Background job failed", {
          tag: "job-queue",
          jobId: job.id,
          type,
          error: error instanceof Error ? (error.stack ?? error.message) : String(error),
        });
        throw error;
      }
    });

  return {
    enqueue: async (db, { type, payload, options }) => {
      await boss.send(type, payload, { ...options, db: fromDrizzle(db, sql) });
    },

    start: async () => {
      await boss.start();
      for (const type of jobTypes) {
        // createQueue leaves an existing queue as it is.
        await boss.createQueue(type, queueOptions);
        await boss.updateQueue(type, queueOptions);
      }
    },

    work: async (handlers, deps) => {
      for (const type of jobTypes) await workOn(type, handlers, deps);
      logger.info("Background job workers started", { tag: "job-queue" });
    },

    schedule: async (type, cron) => {
      if (cron) await boss.schedule(type, cron, {});
      else await boss.unschedule(type);
    },

    stop: () => boss.stop(),
  };
};
