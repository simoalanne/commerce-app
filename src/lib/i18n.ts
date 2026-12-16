import { createTranslator } from "use-intl/core";

import messages from "../en.json";

// Types the keys of `useTranslations`, so a missing message fails the typecheck.
declare module "use-intl" {
  interface AppConfig {
    Locale: "en";
    Messages: typeof messages;
  }
}

export const locale = "en";
export { messages };

/** Store messages outside React, such as in a route's `head`. */
export const translate = createTranslator({ locale, messages });

export const formatDate = (value: string) =>
  new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(new Date(value));
