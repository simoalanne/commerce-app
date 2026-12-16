import { isToolUIPart } from "ai";
import { Streamdown } from "streamdown";
import { useTranslations } from "use-intl";

import { Bubble, BubbleContent } from "@/components/shadcn/bubble";
import { Message, MessageContent } from "@/components/shadcn/message";
import { Trace, TraceLine, TraceTitle } from "@/components/shadcn/trace";
import { ProductCard } from "@/features/catalog/ui/product-card.tsx";
import type { ProductSummary } from "@/lib/store-api.ts";

import type { AssistantMessage } from "./chat.ts";
import { ToolLine } from "./tool-line.tsx";

type Part = AssistantMessage["parts"][number];

/** A few cards help, a whole page of them hides the answer. */
const MAX_CARDS = 6;

export function AssistantMessageRow({
  message,
  isStreaming,
  onNavigate,
}: {
  message: AssistantMessage;
  isStreaming: boolean;
  onNavigate: () => void;
}) {
  if (message.role === "user") {
    return (
      <Message align="end">
        <MessageContent>
          <Bubble align="end" variant="muted">
            <BubbleContent>
              {message.parts.map((part) => (part.type === "text" ? part.text : ""))}
            </BubbleContent>
          </Bubble>
        </MessageContent>
      </Message>
    );
  }

  return (
    <Message>
      <MessageContent className="gap-4">
        {groupParts(message.parts).map((group, index) =>
          group.type === "text" ? (
            <div key={index} className="typeset typeset-chat">
              <Streamdown isAnimating={isStreaming} controls={false}>
                {group.text}
              </Streamdown>
            </div>
          ) : (
            <div key={index} className="flex flex-col gap-3">
              <Trace>
                {group.parts.map((part) => (
                  <ToolLine key={part.toolCallId} part={part} isStreaming={isStreaming} />
                ))}
              </Trace>
              <ProductResults products={findProducts(group.parts)} onNavigate={onNavigate} />
            </div>
          ),
        )}
      </MessageContent>
    </Message>
  );
}

export function ThinkingRow() {
  const t = useTranslations("assistant");

  return (
    <Trace role="status">
      <TraceLine status="running">
        <TraceTitle>{t("thinking")}</TraceTitle>
      </TraceLine>
    </Trace>
  );
}

// The cards come from the tool's output, so prices and stock are the store's,
// not the model's.
function ProductResults({
  products,
  onNavigate,
}: {
  products: ProductSummary[];
  onNavigate: () => void;
}) {
  if (products.length === 0) return null;

  return (
    <ul className="flex scroll-fade-x gap-3 overflow-x-auto pb-2">
      {products.map((product) => (
        <li key={product.id} className="w-40 shrink-0">
          <ProductCard product={product} onNavigate={onNavigate} />
        </li>
      ))}
    </ul>
  );
}

export type ToolPart = Extract<Part, { toolCallId: string }>;

type PartGroup = { type: "text"; text: string } | { type: "tools"; parts: ToolPart[] };

/** Text as it is, and each run of tool calls together. */
const groupParts = (parts: Part[]) =>
  parts.reduce<PartGroup[]>((groups, part) => {
    const last = groups.at(-1);
    if (part.type === "text" && part.text.trim()) return [...groups, part];
    if (!isToolUIPart(part)) return groups;
    if (last?.type === "tools") {
      return [...groups.slice(0, -1), { ...last, parts: [...last.parts, part] }];
    }
    return [...groups, { type: "tools", parts: [part] }];
  }, []);

const findProducts = (parts: ToolPart[]) => {
  const found = parts.flatMap((part): ProductSummary[] => {
    if (part.type === "tool-products_list" && part.state === "output-available") {
      return part.output.items;
    }
    if (part.type === "tool-products_getById" && part.state === "output-available") {
      return [part.output];
    }
    return [];
  });
  return [...new Map(found.map((product) => [product.id, product])).values()].slice(0, MAX_CARDS);
};
