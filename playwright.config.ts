import { defineConfig } from "@playwright/test";

const port = 4173;

/** Runs against the production build, with its own database. See e2e/start-store.ts. */
export default defineConfig({
  testDir: "e2e",
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "retain-on-failure",
    // Set to "chrome" to use the installed browser instead of Playwright's own.
    channel: process.env.PLAYWRIGHT_CHANNEL,
  },
  webServer: {
    command: "bun e2e/start-store.ts",
    env: { PORT: String(port) },
    url: `http://localhost:${port}`,
    timeout: 180_000,
    stdout: "pipe",
    gracefulShutdown: { signal: "SIGTERM", timeout: 10_000 },
  },
});
