import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    env: {
      NODE_ENV: "test",
      JWT_SECRET: "test-secret",
      LOG_LEVEL: "none",
    },
    projects: [
      {
        extends: true,
        test: { name: "unit", include: ["src/**/*.unit.test.ts"] },
      },
      {
        extends: true,
        test: {
          name: "integration",
          include: ["src/**/*.integration.test.ts"],
          setupFiles: ["./src/tests/env.ts", "./src/tests/setup.ts"],
          globalSetup: ["./src/tests/globalSetup.ts"],
          // Starting the container and pushing the schema.
          hookTimeout: 120_000,
        },
      },
    ],
  },
});
