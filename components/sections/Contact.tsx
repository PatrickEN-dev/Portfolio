import type { ComponentType, SVGProps } from "react";
import { Mail, MessageCircle, ArrowUpRight } from "lucide-react";
import { TbBrandLinkedin, TbBrandGithub } from "react-icons/tb";
import { getLocale, getTranslations } from "next-intl/server";
import SectionEyebrow from "@/components/ui/SectionEyebrow";
import CTAButton from "@/components/ui/CTAButton";
import SectionFigure from "@/components/ui/SectionFigure";
import { getContacts, getCvHref } from "@/lib/data";
import type { AppLocale } from "@/i18n/routing";
import type { ContactKey } from "@/lib/types";

const ICONS: Record<ContactKey, ComponentType<SVGProps<SVGSVGElement>>> = {
  Email: Mail,
  WhatsApp: MessageCircle,
  LinkedIn: TbBrandLinkedin,
  GitHub: TbBrandGithub,
};

export default async function Contact() {
  const t = await getTranslations("contact");
  const tUi = await getTranslations("ui");
  const locale = (await getLocale()) as AppLocale;

  return (
    <section className="cv-auto relative px-6 md:px-12 py-20 md:py-32 bg-inverse-bg text-inverse-fg overflow-hidden">
      <div className="grain grain-strong" />

      <div className="relative mx-auto w-full max-w-7xl">
        <SectionEyebrow className="mb-8 md:mb-10">{t("eyebrow")}</SectionEyebrow>

        <div className="grid gap-10 md:gap-20 md:grid-cols-[1fr_auto] items-end">
          <div>
            <h2 className="font-display text-display-lg tracking-tightest max-w-3xl">
              {t("closer")}
            </h2>
            <p className="mt-5 md:mt-6 text-[0.95rem] sm:text-body-lg text-inverse-fg/60 max-w-xl">{t("subtitle")}</p>
            <SectionFigure
              name="reply"
              className="mx-auto mt-7 max-w-[440px] xl:absolute xl:-right-5 xl:-top-[98px] xl:m-0 xl:w-[460px] xl:max-w-none"
            />
          </div>

          <div className="flex flex-wrap gap-2.5 md:gap-3">
            <CTAButton
              href="mailto:patrickandreia2505@gmail.com"
              variant="accent"
              trailing={
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              }
            >
              patrickandreia2505@gmail.com
            </CTAButton>
            <CTAButton
              href={getCvHref(locale)}
              variant="outline"
              external
              className="border-inverse-fg/25 text-inverse-fg hover:border-caramel hover:text-caramel"
              trailing={
                <span className="font-mono text-[0.75rem] text-inverse-fg/50 uppercase tracking-widest group-hover:text-caramel">
                  PDF
                </span>
              }
            >
              {tUi("downloadCV")}
            </CTAButton>
          </div>
        </div>

        <ul className="mt-12 md:mt-16 grid gap-px bg-inverse-fg/10 border-y border-inverse-fg/10">
          {getContacts(locale).map((c) => {
            const Icon = ICONS[c.key];
            const external = c.href.startsWith("http");
            return (
              <li key={c.key} className="min-w-0 bg-inverse-bg">
                <a
                  href={c.href}
                  target={external ? "_blank" : undefined}
                  rel={external ? "noopener noreferrer" : undefined}
                  className="group flex items-center justify-between gap-2 sm:gap-3 md:gap-6 py-4 md:py-5 transition-colors duration-300 hover:text-caramel"
                >
                  <span className="flex items-center gap-2 sm:gap-3 md:gap-4 min-w-0 flex-1">
                    <Icon className="h-5 w-5 shrink-0 text-inverse-fg/50 group-hover:text-caramel transition-colors duration-300" />
                    <span className="font-mono text-label-xs uppercase tracking-wider text-inverse-fg/50 w-16 md:w-20 shrink-0">
                      {t(`labels.${c.key}`)}
                    </span>
                    <span className="min-w-0 text-[0.78rem] min-[390px]:text-sm sm:text-base md:text-body-lg truncate">{c.value}</span>
                  </span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-inverse-fg/40 transition-[transform,color] duration-300 ease-apple group-hover:text-caramel group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </a>
              </li>
            );
          })}
        </ul>

        <footer className="mt-16 md:mt-20 pt-8 pb-[max(0px,env(safe-area-inset-bottom))] border-t border-inverse-fg/10 flex flex-col md:flex-row md:items-center md:justify-between gap-3 md:gap-4 font-mono text-label-xs uppercase text-inverse-fg/40">
          <span>{t("footer")}</span>
          <span>{t("footerRight")}</span>
        </footer>
      </div>
    </section>
  );
}
