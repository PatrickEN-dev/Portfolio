import Image from "next/image";
import { getTranslations, getLocale } from "next-intl/server";
import CTAButton from "@/components/ui/CTAButton";
import LocaleSwitcher from "@/components/ui/LocaleSwitcher";
import ThemeToggle from "@/components/ui/ThemeToggle";
import { contacts, profile, getCvHref } from "@/lib/data";
import type { AppLocale } from "@/i18n/routing";

const LINKS = ["LinkedIn", "GitHub", "Email"] as const;

export default async function Hero() {
  const t = await getTranslations("hero");
  const tUi = await getTranslations("ui");
  const tContact = await getTranslations("contact");
  const locale = (await getLocale()) as AppLocale;

  return (
    <section className="relative grid min-h-[100svh] [container-type:inline-size] md:min-h-screen md:grid-cols-[1.06fr_1fr]">
      <div className="order-2 flex flex-col justify-center px-6 pb-14 pt-9 md:order-1 md:py-14 md:pl-[max(3rem,calc(50cqw-37rem))] md:pr-10">
        <div className="flex flex-wrap items-center justify-between text-body-lg leading-snug">
          <p className="font-semibold">{profile.shortName}</p>
          <div className="-my-3 -mr-3 flex items-center">
            <LocaleSwitcher />
            <ThemeToggle />
          </div>
          <p className="basis-full text-ink-muted">{t("eyebrow")}</p>
        </div>

        <h1 className="mt-7 font-display text-[clamp(3.1rem,7.1vw,7.25rem)] md:text-[clamp(3.1rem,min(7.1vw,11vh),7.25rem)] font-extrabold leading-[0.9] tracking-[-0.012em] md:mt-9">
          {[t("h1Line1"), t("h1Line2"), t("h1Line3"), t("h1Line4")].join(" ")}
        </h1>

        <p className="mt-6 max-w-[46ch] text-[clamp(1.1rem,1.4vw,1.3rem)] leading-normal md:mt-7">{t("subtitle")}</p>

        <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-2 md:mt-9">
          <CTAButton href={getCvHref(locale)} external className="max-sm:w-full">
            {tUi("downloadCV")} (PDF)
          </CTAButton>
          <div className="flex gap-x-7">
            {LINKS.map((key) => {
              const contact = contacts.find((c) => c.key === key);
              if (!contact) return null;
              return (
                <CTAButton key={key} href={contact.href} variant="link" external={contact.href.startsWith("http")}>
                  {tContact(`labels.${key}`)}
                </CTAButton>
              );
            })}
          </div>
        </div>
      </div>

      <div className="relative order-1 h-[40svh] overflow-hidden bg-band md:sticky md:top-0 md:order-2 md:h-screen">
        <Image
          src={profile.portrait}
          alt={profile.shortName}
          fill
          sizes="(max-width: 767px) 100vw, max(49vw, 111vh)"
          className="object-cover object-top saturate-[.84] contrast-[.95]"
          quality={85}
          priority
          fetchPriority="high"
        />
      </div>
    </section>
  );
}
