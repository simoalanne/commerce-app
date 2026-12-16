import { db } from "@/server/testing/database.ts";
import { createTestContext, testStorage } from "@/server/testing/test-context.ts";

import { handleMcpRequest } from "./mcp.ts";

const deps = createTestContext({ db, storage: testStorage });

const send = async (method: string, params: Record<string, unknown>) => {
  const response = await handleMcpRequest(
    new Request("http://localhost/mcp", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    }),
    deps,
  );
  return response.text();
};

describe("MCP", () => {
  it("lists the store's tools as read-only", async () => {
    const body = await send("tools/list", {});

    expect(body).toContain('"name":"products_list"');
    expect(body).toContain('"readOnlyHint":true');
    expect(body).not.toContain("add_to_cart");
    expect(body).not.toContain("orders");
  });

  it("runs a tool", async () => {
    expect(await send("tools/call", { name: "categories_getAll", arguments: {} })).toContain(
      '"structuredContent"',
    );
  });

  it("does not run routes that are not tools", async () => {
    const body = await send("tools/call", {
      name: "orders_getById",
      arguments: { params: { orderId: 1 } },
    });

    expect(body).toMatch(/not found|unknown/i);
  });
});
