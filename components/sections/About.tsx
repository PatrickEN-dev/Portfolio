import type { ReactNode } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import Plate from "@/components/ui/Plate";
import CTAButton from "@/components/ui/CTAButton";
import type { AppLocale } from "@/i18n/routing";
import { getEnglishCertHref, stats } from "@/lib/data";

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-8 gap-y-1 sm:grid-cols-[10rem_1fr]">
      <dt className="text-ink-muted">{label}</dt>
      <dd className="text-body-lg font-semibold leading-snug">{children}</dd>
    </div>
  );
}

const Detail = ({ children }: { children: ReactNode }) => <span className="block text-base font-normal text-ink-muted">{children}</span>;

export default async function About() {
  const t = await getTranslations("about");
  const locale = (await getLocale()) as AppLocale;

  return (
    <section className="relative overflow-hidden pt-20 md:pt-40">
      <div className="column">
        <h2 className="sr-only">{t("title")}</h2>
        <p className="max-w-[24ch] font-display text-display-md font-bold leading-[1.06] sm:max-w-[30ch] md:max-w-[36ch]">
          {t("bioBefore")}
          {t("bioHighlight")}
          {t("bioAfter")}
        </p>
      </div>

      <Plate
        name="viaduct"
        sizes="100vw"
        frame="aspect-[4/3] sm:aspect-[var(--shape)]"
        reach="screen"
        note="large"
        className="mt-12 md:mt-20"
      />

      <div className="column pb-20 pt-12 md:pb-44 md:pt-20">
        <div className="grid gap-x-16 gap-y-7 lg:grid-cols-2">
          <dl className="space-y-7">
            <Fact label={t("summaryLabel")}>{t("summaryFocus")}</Fact>
            <Fact label={t("fichaCargo")}>
              {t("valueCargo")}
              <Detail>{[t("valueSpecialty1"), t("valueSpecialty2"), t("valueSpecialty3")].join(", ")}</Detail>
            </Fact>
            <Fact label={t("fichaDominios")}>{t("valueDominios")}</Fact>
            <Fact label={t("fichaModelo")}>{t("valueModelo")}</Fact>
            <Fact label={t("fichaLocalizacao")}>{t("valueLocalizacao")}</Fact>
          </dl>
          <dl className="space-y-7 max-lg:order-first">
            <Fact label={t("statsTitle")}>
              {stats.map((s) => (
                <span key={s.key} className="block font-display text-[clamp(1.6rem,2.3vw,2.1rem)] font-bold leading-[1.16]">
                  {s.value}
                  {s.suffix} {t(`stat${s.key}`)}
                </span>
              ))}
            </Fact>
            <Fact label={t("fichaIdiomas")}>
              {t("valueIdiomas")}
              <CTAButton href={getEnglishCertHref(locale)} variant="link" external className="!flex -mb-2.5 -mt-1.5 w-fit">
                {t("valueIdiomasCert")}
              </CTAButton>
            </Fact>
            <Fact label={t("fichaFormacao")}>
              {t("valueFormacao")}
              <Detail>{t("valueFormacaoInst")}</Detail>
              <span className="mt-3 block">{t("valueFormacao2")}</span>
              <Detail>
                {t("valueFormacao2Inst")}. {t("valueFormacao2Detail")}
              </Detail>
            </Fact>
          </dl>
        </div>
      </div>
    </section>
  );
}
