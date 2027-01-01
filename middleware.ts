import createMiddleware from "next-intl/middleware";
import { NextRequest } from "next/server";
import { CHOSEN_LOCALE_COOKIE, routing } from "./i18n/routing";
import { visitorLanguage } from "./i18n/visitor-language";

// next-intl would also store the language of any link that was opened. Only the switcher may store it.
const withLocale = createMiddleware({ ...routing, localeCookie: false });

export default function middleware(request: NextRequest) {
  const headers = new Headers(request.headers);
  const chosen = request.cookies.get(CHOSEN_LOCALE_COOKIE)?.value;
  headers.set("accept-language", visitorLanguage(headers.get("accept-language") ?? "", chosen));
  return withLocale(new NextRequest(request, { headers }));
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
