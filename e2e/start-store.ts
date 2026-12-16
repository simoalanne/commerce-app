// Builds the store and starts it in demo mode, on a fresh seeded database.
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { PostgreSqlContainer } from "@testcontainers/postgresql";

import { adminCredentials } from "./admin-credentials.ts";

const root = `${import.meta.dir}/..`;
const port = process.env.PORT ?? "4173";
const container = await new PostgreSqlContainer("postgres:18-alpine").start();
const storageDir = await mkdtemp(join(tmpdir(), "store-e2e-"));

const env = {
  ...process.env,
  NODE_ENV: "production",
  PORT: port,
  PUBLIC_URL: `http://localhost:${port}`,
  DATABASE_URL: container.getConnectionUri(),
  APP_SECRET: "a-secret-that-is-only-for-the-browser-test",
  DEMO_MODE: "true",
  STORAGE_DIR: storageDir,
};

const run = (args: string[], extraEnv: Record<string, string> = {}) => {
  const result = Bun.spawnSync(["bun", ...args], {
    cwd: root,
    env: { ...env, ...extraEnv },
    stdout: "inherit",
    stderr: "inherit",
  });
  if (!result.success) throw new Error(`bun ${args.join(" ")} failed`);
};

run(["run", "build"]);
run(["run", "db:push", "--force"]);
run(["run", "seed"]);
run(["run", "grant-admin", adminCredentials.email], { ADMIN_PASSWORD: adminCredentials.password });

const server = Bun.spawn(["bun", "serve.ts"], {
  cwd: root,
  env,
  stdio: ["ignore", "inherit", "inherit"],
});

const stop = async () => {
  server.kill("SIGTERM");
  await server.exited;
  await container.stop();
  await rm(storageDir, { recursive: true, force: true });
  process.exit(0);
};
process.on("SIGTERM", () => void stop());
process.on("SIGINT", () => void stop());
await server.exited;
