import { hasLocale } from "next-intl";
import createMiddleware from "next-intl/middleware";
import { NextRequest } from "next/server";
import { CHOSEN_LOCALE_COOKIE, ONE_YEAR_IN_SECONDS, routing, type AppLocale } from "./i18n/routing";
import { visitorLanguage } from "./i18n/visitor-language";

// next-intl would also store the language of any link that was opened. Only the switcher may store it.
const withLocale = createMiddleware({ ...routing, localeCookie: false });

export default function middleware(request: NextRequest) {
  const choice = followedFromTheSwitcher(request) ? localeOf(request.nextUrl.pathname) : undefined;
  const chosen = choice ?? request.cookies.get(CHOSEN_LOCALE_COOKIE)?.value;
  const headers = new Headers(request.headers);
  headers.set("accept-language", visitorLanguage(headers.get("accept-language") ?? "", chosen));
  const page = withLocale(new NextRequest(request, { headers }));
  if (choice) page.cookies.set(CHOSEN_LOCALE_COOKIE, choice, { path: "/", maxAge: ONE_YEAR_IN_SECONDS, sameSite: "lax" });
  return page;
}

// Before React is ready, the browser follows the link of the switcher by itself and only the server sees the choice.
// No other link of the site opens one of its own pages.
function followedFromTheSwitcher({ headers }: NextRequest): boolean {
  const referrer = headers.get("referer") ?? "";
  const opensPage = headers.get("sec-fetch-dest") === "document";
  return opensPage && URL.canParse(referrer) && new URL(referrer).host === headers.get("host");
}

function localeOf(pathname: string): AppLocale {
  const [, segment] = pathname.split("/");
  return hasLocale(routing.locales, segment) ? segment : routing.defaultLocale;
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
