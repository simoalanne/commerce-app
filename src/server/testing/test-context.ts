import type { AppContext } from "@/server/context.ts";
import { parseEnv } from "@/server/env.ts";

// A dependency a test did not stub fails loudly on first use instead of
// returning undefined.
const unstubbed = <T extends object>(name: string) =>
  new Proxy({} as T, {
    get: (_, property) => {
      throw new Error(`Test used ${name}.${String(property)} without stubbing it`);
    },
  });

export const testEnv = parseEnv({ NODE_ENV: "test" });

export const createTestContext = (overrides: Partial<AppContext> = {}): AppContext => ({
  headers: new Headers(),
  env: testEnv,
  db: unstubbed("db"),
  auth: { getUserId: async () => null },
  payments: unstubbed("payments"),
  email: unstubbed("email"),
  storage: unstubbed("storage"),
  search: unstubbed("search"),
  jobQueue: unstubbed("jobQueue"),
  assistantModel: null,
  ...overrides,
});

/** Storage whose objects are never read. */
export const testStorage = {
  ...unstubbed<AppContext["storage"]>("storage"),
  getPublicUrl: (objectKey: string) => `https://images.example.com/${objectKey}`,
};
