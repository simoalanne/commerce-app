import { randomUUID } from "node:crypto";

import handler, { createServerEntry } from "@tanstack/react-start/server-entry";

import { serveRobots, serveSitemap } from "@/features/catalog/sitemap.ts";
import { api } from "@/server/api.ts";
import { reportError } from "@/server/interceptors.ts";
import { logger } from "@/server/logger.ts";
import { handleMcpRequest } from "@/server/mcp.ts";
import { handlePaymentRequest } from "@/server/payments/payment-requests.ts";
import { requestContext, resolveClientAddress } from "@/server/request-context.ts";
import { runtime } from "@/server/runtime.ts";
import { filesystemStoragePathPrefix } from "@/server/storage/filesystem.ts";

const { deps, betterAuth } = runtime;

/** Sends each request to the part of the app that owns its path. */
const dispatch = async (
  request: Request,
  options: Parameters<typeof handler.fetch>[1],
): Promise<Response> => {
  const { pathname } = new URL(request.url);

  if (pathname.startsWith("/api/auth/")) return betterAuth.handler(request);
  if (pathname.startsWith("/api/payments/")) return handlePaymentRequest(request, deps);
  if (pathname.startsWith("/api/")) return api.fetch(request);
  if (pathname.startsWith(filesystemStoragePathPrefix) && deps.storage.handleRequest) {
    return deps.storage.handleRequest(request);
  }
  if (pathname === "/mcp") return handleMcpRequest(request, deps);
  if (pathname === "/sitemap.xml") return serveSitemap(deps);
  if (pathname === "/robots.txt") return serveRobots(deps);
  return handler.fetch(request, options);
};

// The visitor's address, for rate limits. The header is ours: it is replaced
// on every request, so a visitor cannot set it.
const CLIENT_ADDRESS_HEADER = "x-client-address";
/** Set by serve.ts, which alone knows the socket. */
const SOCKET_ADDRESS_HEADER = "x-socket-address";

export default createServerEntry({
  fetch: async (incoming, options) => {
    const requestId = randomUUID();
    const clientAddress = resolveClientAddress({
      headers: incoming.headers,
      socketAddress: incoming.headers.get(SOCKET_ADDRESS_HEADER) ?? undefined,
      trustedProxyCount: deps.env.TRUSTED_PROXY_COUNT,
    });

    const request = new Request(incoming);
    request.headers.delete(SOCKET_ADDRESS_HEADER);
    request.headers.delete(CLIENT_ADDRESS_HEADER);
    if (clientAddress) request.headers.set(CLIENT_ADDRESS_HEADER, clientAddress);

    return requestContext.run({ requestId, clientAddress }, async () => {
      const startedAt = Date.now();
      const response = await dispatch(request, options).catch((error: unknown) => {
        reportError(error);
        return new Response("Internal Server Error", { status: 500 });
      });
      logger.debug(`${request.method} ${new URL(request.url).pathname} ${response.status}`, {
        durationMs: Date.now() - startedAt,
      });

      // The response's headers may be immutable.
      const sent = new Response(response.body, response);
      sent.headers.set("x-request-id", requestId);
      return sent;
    });
  },
});
