import { defineConfig } from "drizzle-kit";

import { parseEnv } from "./src/server/env.ts";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/server/db/schema.ts",
  dbCredentials: { url: parseEnv(process.env).DATABASE_URL },
  // pg-boss owns its schema.
  schemaFilter: ["public"],
});
