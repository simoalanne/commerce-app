import { type SupportedLocale, supportedLocales } from "@/lib/locales.ts";

type ParsedLanguage = { value: string; q: number; index: number };

const normalizeLocale = (locale: string) => locale.trim().toLowerCase().replace(/_/g, "-");

const parseAcceptLanguage = (headerValue: string): ParsedLanguage[] =>
  headerValue
    .split(",")
    .flatMap((part, index) => {
      const [rawLocale, ...params] = part.split(";");
      const value = normalizeLocale(rawLocale ?? "");
      if (!value) return [];

      const qParam = params.find((param) => param.trim().toLowerCase().startsWith("q="));
      const q = qParam ? Number.parseFloat(qParam.split("=")[1] ?? "") : 1;
      return [{ value, q: Number.isFinite(q) ? q : 0, index }];
    })
    .sort((a, b) => b.q - a.q || a.index - b.index);

/** The supported locale an `accept-language` header prefers. */
export const resolveSupportedLocale = (headerValue: string | null): SupportedLocale => {
  const fallback = supportedLocales[0];

  for (const { value } of parseAcceptLanguage(headerValue ?? "")) {
    if (value === "*") return fallback;

    const primary = value.split("-")[0];
    const match =
      supportedLocales.find((locale) => normalizeLocale(locale) === value) ??
      supportedLocales.find((locale) => normalizeLocale(locale).split("-")[0] === primary);
    if (match) return match;
  }

  return fallback;
};
