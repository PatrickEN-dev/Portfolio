"use client";

import { useLocale } from "next-intl";
import Link from "next/link";
import { useTransition } from "react";
import { getPathname, useRouter, usePathname } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { cn } from "@/lib/utils";

const LABELS: Record<AppLocale, string> = {
  pt: "PT",
  en: "EN",
  es: "ES",
};

const option =
  "inline-flex h-7 items-center px-2.5 rounded-full font-mono text-[0.75rem] uppercase tracking-wider transition-colors";

export default function LocaleSwitcher() {
  const current = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  return (
    <div
      className={cn(
        "area fixed top-[max(1.25rem,env(safe-area-inset-top))] right-[max(4.5rem,calc(env(safe-area-inset-right)+3.75rem))] z-50 flex items-center gap-0.5 rounded-full border border-espresso/15 bg-linen/90 backdrop-blur-md px-1 py-1",
        pending && "opacity-70"
      )}
      aria-label="Language switcher"
    >
      {routing.locales.map((locale) =>
        locale === current ? (
          <span key={locale} aria-current="true" className={cn(option, "bg-espresso text-linen")}>
            {LABELS[locale]}
          </span>
        ) : (
          <Link
            key={locale}
            href={getPathname({ href: pathname, locale })}
            hrefLang={locale}
            lang={locale}
            prefetch={false}
            onNavigate={(event) => {
              event.preventDefault();
              startTransition(() => router.replace(pathname, { locale }));
            }}
            className={cn(option, "text-espresso/75 hover:text-espresso")}
          >
            {LABELS[locale]}
          </Link>
        )
      )}
    </div>
  );
}
