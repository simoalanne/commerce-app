/** Formats integer cents. `currency` is an ISO 4217 code. */
export const formatMoney = (cents: number, currency: string, locale = "en") =>
  new Intl.NumberFormat(locale, { style: "currency", currency }).format(cents / 100);
