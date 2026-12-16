import * as z from "zod";

const LOCAL_SECRET = "local-development-secret-do-not-deploy";

// Documented publicly by Paytrail for testing; payments with it move no money.
const PAYTRAIL_TEST_MERCHANT_ID = 375917;
const PAYTRAIL_TEST_SECRET_KEY = "SAIPPUAKAUPPIAS";

const PaymentProviderName = z.enum(["PAYTRAIL", "TEST", "STRIPE"]);

/** Every variable has a local default, so local development needs no .env file. */
const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  LOG_LEVEL: z.enum(["silent", "error", "warn", "info", "debug"]).default("info"),

  PORT: z.coerce.number<number>().int().min(1).default(3000),
  /** The address visitors use, for links in emails, sign-in and payment returns. */
  PUBLIC_URL: z.url().default("http://localhost:3000"),
  /** How many proxies in front of the server append to x-forwarded-for. */
  TRUSTED_PROXY_COUNT: z.coerce.number<number>().int().min(0).default(0),
  /** The compose development database. */
  DATABASE_URL: z.string().min(1).default("postgresql://postgres:postgres@localhost:5432/acme_dev"),
  /** Signs sessions, order cookies, test payments and local uploads. */
  APP_SECRET: z.string().min(32).default(LOCAL_SECRET),

  /** Public demo: test payments only, no emails, data reset on a schedule. */
  DEMO_MODE: z.stringbool().default(false),
  DEMO_RESET_CRON: z.string().default("0 4 * * *"),

  PAYMENT_PROVIDERS: z
    .string()
    .default("PAYTRAIL,TEST")
    .transform((value) => value.split(",").map((name) => name.trim()))
    .pipe(z.array(PaymentProviderName).min(1)),
  PAYTRAIL_MERCHANT_ID: z.coerce.number<number>().int().default(PAYTRAIL_TEST_MERCHANT_ID),
  PAYTRAIL_SECRET_KEY: z.string().min(1).default(PAYTRAIL_TEST_SECRET_KEY),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),

  /** The shopping assistant, with any OpenAI-compatible model API. */
  ASSISTANT_ENABLED: z.stringbool().default(false),
  AI_BASE_URL: z.url().optional(),
  AI_MODEL: z.string().optional(),
  /** Not needed by a model running locally. */
  AI_API_KEY: z.string().optional(),
  /** Input and output tokens of all visitors together. At the limit it pauses until next month. */
  ASSISTANT_MONTHLY_TOKENS: z.coerce.number<number>().int().min(0).default(2_000_000),

  EMAIL_PROVIDER: z.enum(["console", "resend"]).default("console"),
  RESEND_API_KEY: z.string().optional(),
  RESEND_FROM_EMAIL: z.email().optional(),

  STORAGE_PROVIDER: z.enum(["filesystem", "r2"]).default("filesystem"),
  STORAGE_DIR: z.string().default(".local/storage"),
  R2_ACCOUNT_ID: z.string().optional(),
  R2_ACCESS_KEY_ID: z.string().optional(),
  R2_SECRET_ACCESS_KEY: z.string().optional(),
  R2_BUCKET: z.string().optional(),
  R2_PUBLIC_BASE_URL: z.url().optional(),
});

export type Env = z.output<typeof EnvSchema>;

type EnvInput = Record<string, string | undefined>;

/** Problems that depend on more than one variable, as messages. */
const findProblems = (env: Env, input: EnvInput) => {
  const requires = (names: (keyof Env)[], reason: string) =>
    names.filter((name) => !input[name]).map((name) => `${name} is required ${reason}`);

  return [
    ...(env.NODE_ENV === "production"
      ? requires(["DATABASE_URL", "PUBLIC_URL", "APP_SECRET"], "in production")
      : []),
    ...(env.NODE_ENV === "production" && env.APP_SECRET === LOCAL_SECRET
      ? ["APP_SECRET must not be the local development value in production"]
      : []),
    ...(env.PAYMENT_PROVIDERS.includes("STRIPE")
      ? requires(["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET"], "for the STRIPE payment provider")
      : []),
    ...(env.ASSISTANT_ENABLED
      ? requires(["AI_BASE_URL", "AI_MODEL"], "with ASSISTANT_ENABLED=true")
      : []),
    ...(env.EMAIL_PROVIDER === "resend"
      ? requires(["RESEND_API_KEY", "RESEND_FROM_EMAIL"], "with EMAIL_PROVIDER=resend")
      : []),
    ...(env.STORAGE_PROVIDER === "r2"
      ? requires(
          [
            "R2_ACCOUNT_ID",
            "R2_ACCESS_KEY_ID",
            "R2_SECRET_ACCESS_KEY",
            "R2_BUCKET",
            "R2_PUBLIC_BASE_URL",
          ],
          "with STORAGE_PROVIDER=r2",
        )
      : []),
    ...(env.DEMO_MODE && env.PAYTRAIL_MERCHANT_ID !== PAYTRAIL_TEST_MERCHANT_ID
      ? ["DEMO_MODE allows only Paytrail's public test merchant"]
      : []),
    ...(env.DEMO_MODE && env.PAYMENT_PROVIDERS.includes("STRIPE")
      ? ["DEMO_MODE does not allow the STRIPE payment provider"]
      : []),
    // Anyone can settle an order with these, so a real store must not offer them.
    ...(env.NODE_ENV === "production" && !env.DEMO_MODE && env.PAYMENT_PROVIDERS.includes("TEST")
      ? ["The TEST payment provider is allowed in production only with DEMO_MODE=true"]
      : []),
    ...(env.NODE_ENV === "production" &&
    !env.DEMO_MODE &&
    env.PAYMENT_PROVIDERS.includes("PAYTRAIL") &&
    env.PAYTRAIL_MERCHANT_ID === PAYTRAIL_TEST_MERCHANT_ID
      ? ["Paytrail's test merchant is allowed in production only with DEMO_MODE=true"]
      : []),
  ];
};

/** Parses the environment, or throws an error naming every problem. */
export const parseEnv = (rawInput: EnvInput): Env => {
  // An empty value in a .env file means unset.
  const input = Object.fromEntries(Object.entries(rawInput).filter(([, value]) => value !== ""));
  const result = EnvSchema.safeParse(input);
  const problems = result.success
    ? findProblems(result.data, input)
    : result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`);

  if (!result.success || problems.length > 0) {
    throw new Error(`Invalid environment:\n${problems.map((line) => `- ${line}`).join("\n")}`);
  }
  return result.data;
};
