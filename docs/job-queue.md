# Job Queue

## Purpose

Background work that must not be lost (order expiry, emails, webhook deliveries, search index invalidation) runs as jobs on [pg-boss](https://github.com/timgit/pg-boss), a Postgres-backed queue that runs inside the app process. Its tables live in their own `pgboss` schema in the app database; pg-boss creates and migrates them on start.

The parts:

- `src/server/jobs/payloads.ts`: one entry per job type, with a Zod schema for the payload. A pg-boss queue is created for each type.
- `src/server/jobs/handlers.ts`: the handler of each type. The handlers live with their features, in `*.job.ts`.
- `src/server/jobs/queue.ts`: the `JobQueue` the app uses (`enqueue`, `start`, `work`, `schedule`, `stop`), built on one `PgBoss` instance.

## Transactional Enqueue

A job is a row, written through the database connection the caller passes:

```ts
await db.transaction(async (tx) => {
  await tx.update(orderTable).set({ status: "EXPIRED" }).where(eq(orderTable.id, orderId));
  await jobQueue.enqueue(tx, { type: "invalidateSearchIndex", payload: { productIds } });
});
```

Given a transaction, the job exists only if the transaction commits, and workers see it after the commit. A rolled-back change leaves no follow-up jobs, and a committed one cannot lose them.

Route handlers built with the transaction builders get `context.enqueueJob(job)`, which enqueues in the handler's transaction. Plain routes that open their own transactions, jobs and payment callbacks call `jobQueue.enqueue(tx, job)` with the queue from their context.

Per-job settings are pg-boss's send options, passed as `options`: `{ startAfter: seconds }` delays a job, `{ retryLimit: 0 }` runs it at most once.

## Running Jobs

`src/server/runtime.ts` calls `jobQueue.start()` before requests are served, since enqueueing looks queues up through pg-boss, then `jobQueue.work(handlers, deps)` to run the handlers in the same process. In demo mode it also schedules `resetDemo`. pg-boss claims jobs with `SELECT ... FOR UPDATE SKIP LOCKED`, so several app instances can run workers against the same database without running a job twice.

Each worker validates the payload with the job's schema, runs the handler, and logs a failure before rethrowing it to pg-boss.

Workers poll their queue (every 2 seconds by default). This keeps the database awake, which matters only for a database that scales to zero; raise pg-boss's polling interval if that becomes a cost.

## Retries

Every queue uses the same policy (`queueOptions` in `queue.ts`): two retries with exponential backoff starting at 5 minutes, capped at an hour. Most jobs succeed on the first attempt, and the rare failure is unlikely to clear up immediately. Jobs that must not repeat, such as refunds, enqueue with `retryLimit: 0`.

A job that exhausts its retries is `failed` and stays in pg-boss's table. Pending-order expiry has no extra safety net: if `expirePendingOrder` fails three times, the order's stock stays reserved until the job is retried.

Handlers should be idempotent where practical: a worker can crash after the work but before pg-boss records completion, and the job then runs again.

## Tests

The integration test setup installs pg-boss's schema and queues in the test database and clears its jobs before a run, and starts the queue without workers in each test file, so tests can enqueue and inspect jobs without running them.
