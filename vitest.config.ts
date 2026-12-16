import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          include: ["src/**/*.unit.test.{ts,tsx}"],
          setupFiles: ["./src/server/testing/silence-logger.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "integration",
          include: ["src/**/*.integration.test.ts"],
          setupFiles: [
            "./src/server/testing/silence-logger.ts",
            "./src/server/testing/integration-setup.ts",
          ],
          globalSetup: ["./src/server/testing/global-setup.ts"],
          // Starting the container and pushing the schema.
          hookTimeout: 120_000,
          // They share the database, and one test replaces everything in it.
          fileParallelism: false,
        },
      },
    ],
  },
});
