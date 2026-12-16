// First run on a machine: tables, demo data and an admin to sign in with.
import { createAdmin } from "@/features/admins/create-admin.ts";
import { seedDemo } from "@/features/demo/seed-demo.ts";
import { getSettings } from "@/features/settings/settings.ts";
import { parseEnv } from "@/server/env.ts";

import { pushSchema } from "./push-schema.ts";
import { withDeps } from "./with-deps.ts";

const env = parseEnv(process.env);
if (env.NODE_ENV === "production") {
  throw new Error("Setup creates an admin with a known password. In production, see the README.");
}

const admin = { email: "admin@example.com", password: "admin-password", name: "Demo Admin" };

await pushSchema(env.DATABASE_URL, { force: true });
await withDeps(async (deps, auth) => {
  await getSettings(deps.db);
  await seedDemo(deps);
  await createAdmin({ auth, db: deps.db }, admin);
});

console.info(`Ready. Start with "bun dev".

  Store  ${env.PUBLIC_URL}
  Admin  ${new URL("/admin", env.PUBLIC_URL)}
         ${admin.email} / ${admin.password}`);
