import { Chat } from "@ai-sdk/react";
import {
  DefaultChatTransport,
  lastAssistantMessageIsCompleteWithToolCalls,
  type UIDataTypes,
  type UIMessage,
} from "ai";
import * as z from "zod";

import { addToCart } from "@/features/cart/use-cart.ts";
import { type ProductDetail, type ProductSummary, storeApi } from "@/lib/store-api.ts";

/** What the cart tool tells the model: how many were added, and what limits it. */
type CartToolOutput = {
  name: string;
  added: number;
  inCart: number;
  mostThatCanBeOrdered: number;
};

// The tools of the assistant's route. Their output comes from the store's own
// routes, so it has the types of the store's client.
export type AssistantMessage = UIMessage<
  unknown,
  UIDataTypes,
  {
    products_list: {
      input: { query?: { q?: string } };
      output: { total: number; items: ProductSummary[] };
    };
    products_getById: { input: { params: { id: number } }; output: ProductDetail };
    categories_getAll: { input: unknown; output: unknown };
    add_to_cart: { input: unknown; output: CartToolOutput };
  }
>;

const CartToolInput = z.object({
  productId: z.int().positive(),
  quantity: z.int().min(1).max(99),
});

const runCartTool = async (input: unknown): Promise<CartToolOutput> => {
  const { productId, quantity } = CartToolInput.parse(input);
  const { body: product } = await storeApi.products.getById.fetch({ params: { id: productId } });
  const { added, inCart, maxQuantity } = addToCart(product, quantity);
  return { name: product.name, added, inCart, mostThatCanBeOrdered: maxQuantity };
};

/**
 * The visitor's conversation. One per page load: it survives moving between
 * pages and closing the sheet, and is not stored anywhere.
 */
export const chat: Chat<AssistantMessage> = new Chat<AssistantMessage>({
  transport: new DefaultChatTransport({ api: "/api/assistant" }),
  // Once the browser has answered the cart tool, the model goes on.
  sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
  onToolCall: async ({ toolCall }) => {
    if (toolCall.toolName !== "add_to_cart") return;

    const { toolCallId } = toolCall;
    const tool = "add_to_cart" as const;
    try {
      const output = await runCartTool(toolCall.input);
      // Not awaited: it waits for the stream that is waiting for this callback.
      void chat.addToolOutput({ tool, toolCallId, output });
    } catch {
      void chat.addToolOutput({
        tool,
        toolCallId,
        state: "output-error",
        errorText: "The product could not be added. It may not exist.",
      });
    }
  },
});
