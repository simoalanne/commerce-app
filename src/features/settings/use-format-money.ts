import { formatMoney } from "@/lib/money.ts";

import { useSettings } from "./use-settings.ts";

/** Formats integer cents in the store's currency. */
export const useFormatMoney = () => {
  const { currency } = useSettings();
  return (cents: number) => formatMoney(cents, currency);
};
