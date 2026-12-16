import { resolveClientAddress } from "./request-context.ts";

const resolve = (trustedProxyCount: number, forwardedFor?: string) =>
  resolveClientAddress({
    headers: new Headers(forwardedFor ? { "x-forwarded-for": forwardedFor } : {}),
    socketAddress: "10.0.0.1",
    trustedProxyCount,
  });

describe("resolveClientAddress", () => {
  it("ignores x-forwarded-for without trusted proxies", () => {
    expect(resolve(0, "203.0.113.5")).toBe("10.0.0.1");
  });

  it("counts trusted proxies from the socket, so a visitor cannot forge an address", () => {
    expect(resolve(1, "6.6.6.6, 203.0.113.5")).toBe("203.0.113.5");
    expect(resolve(2, "6.6.6.6, 203.0.113.5, 10.0.0.2")).toBe("203.0.113.5");
  });

  it("falls back to the first known address when the chain is shorter than expected", () => {
    expect(resolve(3, "203.0.113.5")).toBe("203.0.113.5");
    expect(resolve(1)).toBe("10.0.0.1");
  });
});
