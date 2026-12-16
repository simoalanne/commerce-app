import { AsyncLocalStorage } from "node:async_hooks";

type RequestContext = {
  requestId: string;
  /** The visitor's address, or undefined where the runtime does not tell it. */
  clientAddress: string | undefined;
};

// Set once per incoming request in server.ts. Pages rendered on the server call
// the API in-process, so those calls share the visitor's context.
export const requestContext = new AsyncLocalStorage<RequestContext>();

/**
 * The address seen by the outermost trusted proxy, counted from the socket: 0
 * proxies is the socket address, 1 the last `x-forwarded-for` entry, and so on.
 * Which count is right depends on the host.
 */
export const resolveClientAddress = ({
  headers,
  socketAddress,
  trustedProxyCount,
}: {
  headers: Headers;
  socketAddress: string | undefined;
  trustedProxyCount: number;
}) => {
  const chain = [...(headers.get("x-forwarded-for")?.split(",") ?? []), socketAddress ?? ""].map(
    (address) => address.trim(),
  );
  return chain[Math.max(0, chain.length - 1 - trustedProxyCount)] || undefined;
};
