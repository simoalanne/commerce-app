import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { SearchIcon } from "lucide-react";
import { type ComponentProps, useEffect, useState } from "react";
import { useTranslations } from "use-intl";

import {
  Command,
  CommandDialog,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/shadcn/command";
import { useSettings } from "@/features/settings/use-settings.ts";
import { formatMoney } from "@/lib/money.ts";
import { storeApi } from "@/lib/store-api.ts";

/** What the API accepts as a search. */
const MIN_LENGTH = 2;
const TYPING_PAUSE_MS = 200;

/** Searches while typing. Enter shows every result on the product list. */
export function SearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations("search");

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("title")}
      description={t("description")}
      className="top-20 sm:max-w-xl"
    >
      <SearchContent close={() => onOpenChange(false)} />
    </CommandDialog>
  );
}

function SearchContent({ close }: { close: () => void }) {
  const t = useTranslations("search");
  const { currency } = useSettings();
  const navigate = useNavigate();
  const [text, setText] = useState("");
  const query = text.trim();
  const searched = useDebounced(query);
  const isSearching = searched.length >= MIN_LENGTH;

  const popular = useQuery(storeApi.search.getInitialData.queryOptions());
  const found = useQuery({
    ...storeApi.search.query.queryOptions({ request: { query: { q: searched } } }),
    enabled: isSearching,
    placeholderData: keepPreviousData,
  });
  const results = (isSearching ? found.data : popular.data)?.body.results;
  const hasNoResults =
    isSearching &&
    !found.isPlaceholderData &&
    results !== undefined &&
    Object.values(results).every((items) => items.length === 0);

  const go = (navigation: Promise<void>) => {
    close();
    void navigation;
  };

  return (
    // The server has matched the results already.
    <Command shouldFilter={false}>
      <CommandInput
        value={text}
        onValueChange={setText}
        maxLength={100}
        aria-label={t("title")}
        placeholder={t("placeholder")}
      />
      <CommandList className="max-h-96">
        {query ? (
          <CommandGroup>
            <CommandItem
              value="all"
              onSelect={() => go(navigate({ to: "/products", search: { q: query } }))}
            >
              <SearchIcon />
              {t("showAll", { query })}
            </CommandItem>
          </CommandGroup>
        ) : null}
        {hasNoResults ? (
          <p className="py-6 text-center text-sm text-muted-foreground" role="status">
            {t("empty", { query: searched })}
          </p>
        ) : null}
        {results && results.vendors.length > 0 ? (
          <CommandGroup heading={t("vendors")}>
            {results.vendors.map(({ id, slug, name, imageUrl }) => (
              <ResultItem
                key={id}
                value={`vendor-${id}`}
                name={name}
                imageUrl={imageUrl}
                onSelect={() => go(navigate({ to: "/vendors/$slug", params: { slug } }))}
              />
            ))}
          </CommandGroup>
        ) : null}
        {results && results.categories.length > 0 ? (
          <CommandGroup heading={t("categories")}>
            {results.categories.map(({ id, slug, name, imageUrl }) => (
              <ResultItem
                key={id}
                value={`category-${id}`}
                name={name}
                imageUrl={imageUrl}
                onSelect={() => go(navigate({ to: "/products", search: { category: slug } }))}
              />
            ))}
          </CommandGroup>
        ) : null}
        {results && results.products.length > 0 ? (
          <CommandGroup heading={t(isSearching ? "products" : "suggestions")}>
            {results.products.map(({ id, slug, name, imageUrl, priceCents }) => (
              <ResultItem
                key={id}
                value={`product-${id}`}
                name={name}
                imageUrl={imageUrl}
                detail={formatMoney(priceCents, currency)}
                onSelect={() => go(navigate({ to: "/products/$slug", params: { slug } }))}
              />
            ))}
          </CommandGroup>
        ) : null}
      </CommandList>
    </Command>
  );
}

function ResultItem({
  name,
  imageUrl,
  detail,
  ...props
}: {
  name: string;
  imageUrl: string | null;
  detail?: string;
} & Pick<ComponentProps<typeof CommandItem>, "value" | "onSelect">) {
  return (
    <CommandItem {...props}>
      {imageUrl ? (
        <img src={imageUrl} alt="" className="size-10 rounded-md object-cover" />
      ) : (
        <span className="size-10 rounded-md bg-muted" />
      )}
      <span className="flex-1 truncate font-medium">{name}</span>
      {detail ? <span className="text-muted-foreground tabular-nums">{detail}</span> : null}
    </CommandItem>
  );
}

const useDebounced = (value: string) => {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [value]);

  return debounced;
};
