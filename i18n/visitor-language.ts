import { hasLocale } from "next-intl";
import { routing, type AppLocale } from "./routing";

const FOR_UNTRANSLATED_LANGUAGES: AppLocale = "en";

const translated = new RegExp(`(^|,)\\s*(${routing.locales.join("|")})\\b`, "i");

// Search robots state no language: they keep the default locale, the canonical address of "/".
const statesNoLanguage = (acceptLanguage: string) => acceptLanguage === "" || acceptLanguage === "*";

export function visitorLanguage(acceptLanguage: string, chosen?: string): string {
  if (hasLocale(routing.locales, chosen)) return chosen;
  if (statesNoLanguage(acceptLanguage) || translated.test(acceptLanguage)) return acceptLanguage;
  return FOR_UNTRANSLATED_LANGUAGES;
}
