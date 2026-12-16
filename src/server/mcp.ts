import { errorResponse } from "@better-rest/server";
import { createMcpHandler, fromJsonSchema, McpServer } from "@modelcontextprotocol/server";

import { storeTools } from "@/features/assistant/store-tools.ts";

import type { AppDeps } from "./context.ts";
import { consumeVisitorLimit, MINUTE_MS } from "./rate-limit.ts";

const rateLimit = { name: "mcp", windowMs: MINUTE_MS, max: 60 };

/** The store's public tools for external agents. Read-only, without sign-in. */
export const handleMcpRequest = async (request: Request, deps: AppDeps): Promise<Response> => {
  try {
    await consumeVisitorLimit(rateLimit);
  } catch (error) {
    return errorResponse(error);
  }

  const handler = createMcpHandler(() => {
    const server = new McpServer({ name: "store", version: "1.0.0" });
    for (const { definition, call } of storeTools) {
      const { name, inputSchema, outputSchema, ...config } = definition;
      server.registerTool(
        name,
        {
          ...config,
          inputSchema: fromJsonSchema<Record<string, unknown>>(inputSchema),
          ...(outputSchema && { outputSchema: fromJsonSchema(outputSchema) }),
        },
        (args, { mcpReq }) =>
          call(args, {
            // No headers: an agent is always an anonymous visitor.
            context: { ...deps, headers: new Headers() },
            signal: mcpReq.signal,
          }),
      );
    }
    return server;
  });
  return handler.fetch(request);
};
