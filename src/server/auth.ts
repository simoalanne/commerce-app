import { drizzleAdapter } from "@better-auth/drizzle-adapter/relations-v2";
import { betterAuth } from "better-auth";

import type { Db } from "./db/client.ts";
import { sessionTable, userCredentialTable, userTable, verificationTable } from "./db/schema.ts";
import type { Env } from "./env.ts";

/**
 * Email and password sign-in for admins, with sessions in the database and
 * httpOnly cookies. Nobody can sign up: accounts come from `createUser` in
 * features/admins/create-admin.ts.
 */
export const createAuth = ({ db, env }: { db: Db; env: Env }) =>
  betterAuth({
    baseURL: env.PUBLIC_URL,
    basePath: "/api/auth",
    secret: env.APP_SECRET,
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: {
        user: userTable,
        session: sessionTable,
        account: userCredentialTable,
        verification: verificationTable,
      },
    }),
    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 8 },
    rateLimit: { enabled: env.NODE_ENV === "production" },
    advanced: {
      // server.ts sets it from the trusted proxies, replacing what was sent.
      ipAddress: { ipAddressHeaders: ["x-client-address"] },
    },
    telemetry: { enabled: false },
  });

export type Auth = ReturnType<typeof createAuth>;
