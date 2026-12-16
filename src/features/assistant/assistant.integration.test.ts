import { createApp, RouteError } from "@better-rest/server";
import {
  type LanguageModel,
  readUIMessageStream,
  simulateReadableStream,
  type UIMessage,
  type UIMessageChunk,
} from "ai";
import { parseJsonEventStream, uiMessageChunkSchema } from "ai";
import { MockLanguageModelV4 } from "ai/test";

import { PostgresSearchProvider } from "@/features/catalog/search.ts";
import type { AppContext } from "@/server/context.ts";
import { assistantUsageTable } from "@/server/db/schema.ts";
import { sendErrors } from "@/server/interceptors.ts";
import { db } from "@/server/testing/database.ts";
import { createProduct } from "@/server/testing/factories.ts";
import { createTestContext, testEnv, testStorage } from "@/server/testing/test-context.ts";

import { getUsedTokens } from "./assistant-usage.ts";
import { assistantRoute } from "./assistant.route.ts";
import { storeTools } from "./store-tools.ts";

type StreamPart =
  Extract<
    Awaited<ReturnType<MockLanguageModelV4["doStream"]>>["stream"],
    ReadableStream
  > extends ReadableStream<infer T>
    ? T
    : never;

const usage = {
  inputTokens: { total: 100, noCache: 100, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 20, text: 20, reasoning: 0 },
};
const finish = (unified: "stop" | "tool-calls"): StreamPart => ({
  type: "finish",
  usage,
  finishReason: { unified, raw: undefined },
});
const callTool = (toolName: string, input: unknown): StreamPart[] => [
  { type: "tool-call", toolCallId: `call-${toolName}`, toolName, input: JSON.stringify(input) },
  finish("tool-calls"),
];
const say = (text: string): StreamPart[] => [
  { type: "text-start", id: "text" },
  { type: "text-delta", id: "text", delta: text },
  { type: "text-end", id: "text" },
  finish("stop"),
];

/** A model that answers with these steps, one after the other. */
const scriptedModel = (...steps: StreamPart[][]) => {
  let step = 0;
  return new MockLanguageModelV4({
    doStream: async () => ({
      stream: simulateReadableStream({ chunks: steps[step++] ?? say("Script is over") }),
    }),
  });
};

const ask = (
  model: LanguageModel | null,
  messages: unknown[] = [userMessage("Do you have honey?")],
  deps: Partial<AppContext> = {},
) => {
  const context = createTestContext({
    db,
    storage: testStorage,
    search: new PostgresSearchProvider({ db, storage: testStorage }),
    assistantModel: model,
    ...deps,
  });
  return createApp({ assistantRoute }, { context, interceptors: [sendErrors] }).fetch(
    new Request("http://localhost/api/assistant", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ messages }),
    }),
  );
};

const userMessage = (text: string) => ({
  id: "user",
  role: "user",
  parts: [{ type: "text", text }],
});

/** The assistant's message as the browser assembles it from the stream. */
const readReply = async (response: Response) => {
  if (!response.body) throw new Error("No response body");
  const chunks = parseJsonEventStream({
    stream: response.body,
    schema: uiMessageChunkSchema,
  }).pipeThrough(
    new TransformStream<{ success: boolean; value?: UIMessageChunk }, UIMessageChunk>({
      transform: (result, controller) => {
        if (result.success && result.value) controller.enqueue(result.value);
      },
    }),
  );
  let reply: UIMessage | undefined;
  for await (const message of readUIMessageStream({ stream: chunks, onError: () => {} })) {
    reply = message;
  }
  return reply;
};

const errorCode = async (response: Response) => {
  const body: unknown = await response.json();
  return body && typeof body === "object" && "code" in body ? body.code : undefined;
};

beforeEach(() => db.delete(assistantUsageTable));

describe("store tools", () => {
  // Exposing another route to models is deliberate: it has to be added here.
  it("are exactly the three read-only catalog routes", () => {
    expect(
      storeTools.map(({ definition, route }) => [definition.name, route.method, route.path]),
    ).toEqual([
      ["categories_getAll", "GET", "/api/store/categories"],
      ["products_getById", "GET", "/api/store/products/:id"],
      ["products_list", "GET", "/api/store/products"],
    ]);
  });
});

describe("assistant", () => {
  it("searches the store and answers", async () => {
    const product = await createProduct({ name: { en: "Assistant honey" } });
    const context = createTestContext({ db, storage: testStorage });
    await new PostgresSearchProvider(context).invalidateIndex({ productIds: [product.id] });
    const model = scriptedModel(
      callTool("products_list", { query: { q: "assistant honey" } }),
      say("Yes, one kind."),
    );

    const reply = await readReply(await ask(model));

    expect(reply?.parts).toMatchObject([
      { type: "step-start" },
      {
        type: "tool-products_list",
        state: "output-available",
        output: { total: 1, items: [{ id: product.id, name: "Assistant honey", priceCents: 990 }] },
      },
      { type: "step-start" },
      { type: "text", text: "Yes, one kind." },
    ]);
  });

  it("leaves adding to the cart to the browser, and continues with its result", async () => {
    const model = scriptedModel(callTool("add_to_cart", { productId: 1, quantity: 2 }));
    const request = await readReply(await ask(model));
    expect(request?.parts).toMatchObject([
      { type: "step-start" },
      { type: "tool-add_to_cart", state: "input-available", input: { productId: 1, quantity: 2 } },
    ]);

    const continued = scriptedModel(say("Added two."));
    const answered = {
      ...request,
      id: "assistant",
      parts: [
        {
          type: "tool-add_to_cart",
          toolCallId: "call-add_to_cart",
          state: "output-available",
          input: { productId: 1, quantity: 2 },
          output: { added: 2, inCart: 2 },
        },
      ],
    };
    await readReply(await ask(continued, [userMessage("Add two jars"), answered]));

    expect(JSON.stringify(continued.doStreamCalls[0]?.prompt)).toContain('"inCart":2');
  });

  it("offers the model only the store tools and the cart", async () => {
    const model = scriptedModel(say("Hello"));
    await readReply(await ask(model));

    expect(model.doStreamCalls[0]?.tools?.map((tool) => tool.name)).toEqual([
      "categories_getAll",
      "products_getById",
      "products_list",
      "add_to_cart",
    ]);
  });

  it("reports a tool that does not exist to the model instead of running anything", async () => {
    const model = scriptedModel(callTool("orders_getById", { params: { orderId: 1 } }), say("No."));

    const reply = await readReply(await ask(model));

    expect(JSON.stringify(reply?.parts)).toContain("output-error");
    expect(JSON.stringify(reply?.parts)).not.toContain("output-available");
  });

  it("stops after five steps", async () => {
    const search = callTool("categories_getAll", {});
    const model = scriptedModel(...Array.from({ length: 9 }, () => search));
    await readReply(await ask(model));

    expect(model.doStreamCalls).toHaveLength(5);
  });

  it("counts the tokens of every step, and pauses at the monthly limit", async () => {
    await readReply(await ask(scriptedModel(callTool("categories_getAll", {}), say("Done"))));
    expect(await getUsedTokens(db)).toBe(240);

    const response = await ask(scriptedModel(say("Hi")), undefined, {
      env: { ...testEnv, ASSISTANT_MONTHLY_TOKENS: 240 },
    });
    expect(response.status).toBe(503);
    expect(await errorCode(response)).toBe("ASSISTANT_USAGE_LIMIT_REACHED");
  });

  it("is unavailable without a model", async () => {
    expect(await errorCode(await ask(null))).toBe("ASSISTANT_UNAVAILABLE");
  });

  it("rejects conversations that are too many, too long or malformed", async () => {
    const model = scriptedModel();
    const tooMany = Array.from({ length: 31 }, () => userMessage("Hi"));

    expect((await ask(model, tooMany)).status).toBe(400);
    expect((await ask(model, [userMessage("x".repeat(80_001))])).status).toBe(400);
    expect((await ask(model, [{ ...userMessage("Hi"), role: "system" }])).status).toBe(400);
    expect(await errorCode(await ask(model, [{ id: "1", role: "user", parts: "Hi" }]))).toBe(
      "INVALID_MESSAGES",
    );
    expect(model.doStreamCalls).toHaveLength(0);
  });

  it("hides the details of a provider failure", async () => {
    const model = new MockLanguageModelV4({
      doStream: async () => {
        throw new RouteError("secret key sk-123 is invalid", { status: 401 });
      },
    });

    const body = await (await ask(model)).text();

    expect(body).toContain("ASSISTANT_FAILED");
    expect(body).not.toContain("sk-123");
  });
});
