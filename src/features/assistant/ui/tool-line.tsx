import { LayoutGridIcon, PackageIcon, SearchIcon, ShoppingBagIcon, WrenchIcon } from "lucide-react";
import { useTranslations } from "use-intl";

import { TraceIcon, TraceLine, TraceTitle } from "@/components/shadcn/trace";

import type { ToolPart } from "./assistant-message.tsx";

const icons = {
  "tool-products_list": SearchIcon,
  "tool-products_getById": PackageIcon,
  "tool-categories_getAll": LayoutGridIcon,
  "tool-add_to_cart": ShoppingBagIcon,
  "dynamic-tool": WrenchIcon,
};

/** What the assistant did, in one line. */
export function ToolLine({ part, isStreaming }: { part: ToolPart; isStreaming: boolean }) {
  const title = useToolTitle(part);
  const Icon = icons[part.type];
  const isDone = part.state === "output-available";
  const hasFailed = part.state === "output-error" || (!isDone && !isStreaming);

  return (
    <TraceLine status={hasFailed ? "error" : isDone ? undefined : "running"}>
      <TraceIcon>
        <Icon />
      </TraceIcon>
      <TraceTitle>{title}</TraceTitle>
    </TraceLine>
  );
}

const useToolTitle = (part: ToolPart) => {
  const t = useTranslations("assistant.tools");

  if (part.state === "output-error") return t("failed");
  switch (part.type) {
    case "tool-products_list": {
      if (part.state !== "output-available") return t("searching");
      const query = part.input.query?.q;
      return query ? t("searched", { query }) : t("browsed");
    }
    case "tool-products_getById":
      return part.state === "output-available"
        ? t("read", { name: part.output.name })
        : t("reading");
    case "tool-categories_getAll":
      return t("categories");
    case "tool-add_to_cart": {
      if (part.state !== "output-available") return t("adding");
      const { name, added } = part.output;
      return added > 0 ? t("added", { name }) : t("notAdded", { name });
    }
    default:
      return t("failed");
  }
};
