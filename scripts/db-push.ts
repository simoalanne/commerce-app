// Creates or updates the tables. `--force` skips questions about losing data.
import { parseEnv } from "@/server/env.ts";

import { pushSchema } from "./push-schema.ts";

await pushSchema(parseEnv(process.env).DATABASE_URL, { force: process.argv.includes("--force") });
