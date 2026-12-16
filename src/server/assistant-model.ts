import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import type { LanguageModel } from "ai";

import type { Env } from "./env.ts";

export const createAssistantModel = (env: Env): LanguageModel | null => {
  if (!env.ASSISTANT_ENABLED || !env.AI_BASE_URL || !env.AI_MODEL) return null;

  const provider = createOpenAICompatible({
    name: "assistant",
    baseURL: env.AI_BASE_URL,
    apiKey: env.AI_API_KEY,
    includeUsage: true,
  });
  return provider(env.AI_MODEL);
};
