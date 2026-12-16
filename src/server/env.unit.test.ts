import { parseEnv } from "./env.ts";

const production = {
  NODE_ENV: "production",
  DATABASE_URL: "postgresql://localhost/store",
  PUBLIC_URL: "https://store.example.com",
  APP_SECRET: "a-secret-of-at-least-thirty-two-characters",
};

describe("parseEnv", () => {
  it("needs nothing locally", () => {
    expect(parseEnv({})).toMatchObject({
      NODE_ENV: "development",
      PAYMENT_PROVIDERS: ["PAYTRAIL", "TEST"],
    });
  });

  it("names every missing production value", () => {
    expect(() => parseEnv({ NODE_ENV: "production", DEMO_MODE: "true" })).toThrow(
      /DATABASE_URL[\s\S]*PUBLIC_URL[\s\S]*APP_SECRET/,
    );
  });

  it("refuses the local secret in production", () => {
    expect(() =>
      parseEnv({
        ...production,
        DEMO_MODE: "true",
        APP_SECRET: "local-development-secret-do-not-deploy",
      }),
    ).toThrow(/APP_SECRET must not be/);
  });

  it("allows test payments in production only in demo mode", () => {
    expect(parseEnv({ ...production, DEMO_MODE: "true" }).DEMO_MODE).toBe(true);
    expect(() => parseEnv(production)).toThrow(/TEST payment provider[\s\S]*test merchant/);
  });

  it("refuses a real Paytrail merchant in demo mode", () => {
    expect(() =>
      parseEnv({ ...production, DEMO_MODE: "true", PAYTRAIL_MERCHANT_ID: "123456" }),
    ).toThrow(/public test merchant/);
  });

  it("requires a provider's credentials when it is switched on", () => {
    expect(() => parseEnv({ STORAGE_PROVIDER: "r2" })).toThrow(/R2_BUCKET is required/);
    expect(() => parseEnv({ EMAIL_PROVIDER: "resend" })).toThrow(/RESEND_API_KEY is required/);
  });
});
