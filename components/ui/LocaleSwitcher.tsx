"use client";

import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { useRouter, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { cn } from "@/lib/utils";

const LABELS: Record<string, string> = {
  pt: "PT",
  en: "EN",
  es: "ES",
};

export default function LocaleSwitcher() {
  const t = useTranslations("ui");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();

  const change = (nextLocale: string) => {
    startTransition(() => {
      router.replace(pathname, { locale: nextLocale as (typeof routing.locales)[number] });
    });
  };

  return (
    <div role="group" aria-label={t("language")} className={cn("flex items-center", pending && "opacity-70")}>
      {routing.locales.map((l) => {
        const active = l === locale;
        return (
          <button
            key={l}
            type="button"
            onClick={() => change(l)}
            disabled={pending || active}
            className={cn(
              "flex h-11 min-w-9 min-[360px]:min-w-11 items-center justify-center px-1.5 text-[0.95rem] font-semibold underline-offset-[0.4em] transition-colors duration-200",
              active ? "text-ink underline decoration-sun decoration-2" : "text-ink-muted hover:text-ink",
            )}
            aria-current={active ? "true" : undefined}
          >
            {LABELS[l] ?? l}
          </button>
        );
      })}
    </div>
  );
}
