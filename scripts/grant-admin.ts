// Creates an admin, or sets the password of an existing user and makes them one.
import { createAdmin } from "@/features/admins/create-admin.ts";

import { withDeps } from "./with-deps.ts";

const [email, password = process.env.ADMIN_PASSWORD] = process.argv.slice(2);
if (!email?.includes("@") || !password || password.length < 8) {
  console.error(
    "Usage: ADMIN_PASSWORD=<at least 8 characters> bun run grant-admin <email>\n" +
      "The password can also be the second argument, which leaves it in the shell history.",
  );
  process.exit(1);
}

await withDeps(async (deps, auth) => {
  await createAdmin({ auth, db: deps.db }, { email, password, name: email.split("@")[0] ?? email });
  console.info(`${email} can now sign in at ${new URL("/admin", deps.env.PUBLIC_URL)}`);
});
