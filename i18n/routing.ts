import { defineRouting } from "next-intl/routing";

export const CHOSEN_LOCALE_COOKIE = "NEXT_LOCALE";

export const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365;

export const routing = defineRouting({
  locales: ["pt", "en", "es"],
  defaultLocale: "pt",
  localePrefix: "as-needed",
  localeCookie: { name: CHOSEN_LOCALE_COOKIE, maxAge: ONE_YEAR_IN_SECONDS },
});

export type AppLocale = (typeof routing.locales)[number];
