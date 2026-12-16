import type { LanguageModel } from "ai";

import type { SearchProvider } from "@/features/catalog/search.types.ts";
import type { ObjectStorage } from "@/server/storage/storage.ts";

import type { SessionReader } from "./access.ts";
import type { Db } from "./db/client.ts";
import type { EmailSender } from "./email/email.ts";
import type { Env } from "./env.ts";
import type { JobQueue } from "./jobs/queue.ts";
import type { PaymentProviders } from "./payments/provider.ts";

/**
 * Everything with side effects, built once in runtime.ts. Routes get it as
 * context, jobs and payment callbacks as an argument.
 */
export type AppDeps = {
  env: Env;
  db: Db;
  auth: SessionReader;
  payments: PaymentProviders;
  email: EmailSender;
  storage: ObjectStorage;
  search: SearchProvider;
  jobQueue: JobQueue;
  /** Null when the assistant is switched off. */
  assistantModel: LanguageModel | null;
};

/** The initial context of every route. */
export type AppContext = AppDeps & { headers: Headers };
