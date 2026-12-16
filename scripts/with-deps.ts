import type { Auth } from "@/server/auth.ts";
import type { AppDeps } from "@/server/context.ts";
import { createDeps } from "@/server/deps.ts";
import { parseEnv } from "@/server/env.ts";

/** Runs a script with the app's dependencies, then lets the process exit. */
export const withDeps = async (run: (deps: AppDeps, auth: Auth) => Promise<void>) => {
  const { deps, betterAuth, close } = createDeps(parseEnv(process.env));
  try {
    await run(deps, betterAuth);
  } finally {
    await close();
  }
};
