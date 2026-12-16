import { useChat } from "@ai-sdk/react";
import { ArrowUpIcon, RotateCcwIcon, SparklesIcon, SquareIcon } from "lucide-react";
import { type SyntheticEvent, useRef, useState } from "react";
import { useTranslations } from "use-intl";

import { Button } from "@/components/shadcn/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/shadcn/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@/components/shadcn/input-group";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/shadcn/message-scroller";

import { AssistantError } from "./assistant-error.tsx";
import { AssistantMessageRow, ThinkingRow } from "./assistant-message.tsx";
import { chat } from "./chat.ts";

const suggestions = ["gift", "breakfast", "coffee"] as const;

export function AssistantChat({ onNavigate }: { onNavigate: () => void }) {
  const t = useTranslations("assistant");
  const { messages, status, error, sendMessage, regenerate, stop, setMessages, clearError } =
    useChat({ chat });
  const isBusy = status === "submitted" || status === "streaming";
  const send = (text: string) => void sendMessage({ text });

  const restart = () => {
    void stop();
    clearError();
    setMessages([]);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {messages.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <SparklesIcon />
            </EmptyMedia>
            <EmptyTitle>{t("emptyTitle")}</EmptyTitle>
            <EmptyDescription>{t("emptyDescription")}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            {suggestions.map((suggestion) => (
              <Button
                key={suggestion}
                variant="outline"
                size="sm"
                onClick={() => send(t(`suggestions.${suggestion}`))}
              >
                {t(`suggestions.${suggestion}`)}
              </Button>
            ))}
          </EmptyContent>
        </Empty>
      ) : (
        <MessageScrollerProvider autoScroll>
          <MessageScroller className="flex-1">
            <MessageScrollerViewport>
              <MessageScrollerContent className="p-4">
                {messages.map((message) => (
                  <MessageScrollerItem
                    key={message.id}
                    messageId={message.id}
                    scrollAnchor={message.role === "user"}
                  >
                    <AssistantMessageRow
                      message={message}
                      isStreaming={isBusy && message === messages.at(-1)}
                      onNavigate={onNavigate}
                    />
                  </MessageScrollerItem>
                ))}
                {status === "submitted" ? (
                  <MessageScrollerItem messageId="thinking">
                    <ThinkingRow />
                  </MessageScrollerItem>
                ) : null}
                {error ? (
                  <MessageScrollerItem messageId="error">
                    <AssistantError error={error} onRetry={() => void regenerate()} />
                  </MessageScrollerItem>
                ) : null}
              </MessageScrollerContent>
            </MessageScrollerViewport>
            <MessageScrollerButton aria-label={t("latest")} />
          </MessageScroller>
        </MessageScrollerProvider>
      )}

      <div className="flex flex-col gap-2 border-t p-4">
        {messages.length > 0 ? (
          <Button variant="ghost" size="xs" className="self-end" onClick={restart}>
            <RotateCcwIcon data-icon="inline-start" />
            {t("restart")}
          </Button>
        ) : null}
        <PromptInput isBusy={isBusy} onSend={send} onStop={() => void stop()} />
      </div>
    </div>
  );
}

function PromptInput({
  isBusy,
  onSend,
  onStop,
}: {
  isBusy: boolean;
  onSend: (text: string) => void;
  onStop: () => void;
}) {
  const t = useTranslations("assistant");
  const [text, setText] = useState("");
  const formRef = useRef<HTMLFormElement>(null);
  const canSend = text.trim().length > 0 && !isBusy;

  const submit = (event: SyntheticEvent) => {
    event.preventDefault();
    if (!canSend) return;
    onSend(text.trim());
    setText("");
  };

  return (
    <form ref={formRef} onSubmit={submit}>
      <InputGroup>
        <InputGroupTextarea
          value={text}
          maxLength={1000}
          aria-label={t("inputLabel")}
          placeholder={t("inputPlaceholder")}
          className="max-h-40"
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            // Enter while composing a character picks it, it does not send.
            if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
            event.preventDefault();
            formRef.current?.requestSubmit();
          }}
        />
        <InputGroupAddon align="block-end" className="justify-end">
          {isBusy ? (
            <InputGroupButton
              size="icon-sm"
              variant="secondary"
              aria-label={t("stop")}
              onClick={onStop}
            >
              <SquareIcon />
            </InputGroupButton>
          ) : (
            <InputGroupButton
              type="submit"
              size="icon-sm"
              variant="default"
              aria-label={t("send")}
              disabled={!canSend}
            >
              <ArrowUpIcon />
            </InputGroupButton>
          )}
        </InputGroupAddon>
      </InputGroup>
    </form>
  );
}
