import Image from "next/image";
import type { CSSProperties } from "react";
import { getTranslations } from "next-intl/server";
import { skillsCategories } from "@/lib/data";
import { trackLayers } from "@/lib/plates";

export default async function Skills() {
  const t = await getTranslations("skills");
  const tPlate = await getTranslations("plates.track");

  return (
    <section className="cv-auto relative [--tall:1330px] md:[--tall:1440px] lg:[--tall:890px] xl:[--tall:910px] pb-20 md:pb-44">
      <div className="column">
        <h2 className="max-w-[24ch] font-display text-display-lg">{t("title")}</h2>

        <div className="mt-10 grid items-start gap-x-16 gap-y-10 md:mt-14 lg:grid-cols-[1.12fr_1fr]">
          <figure className="track min-w-0">
            <div role="img" aria-label={tPlate("alt")} className="relative aspect-[1200/1160]">
              <Image src="/plates/track-shadow.webp" alt="" fill sizes="(max-width: 1024px) 100vw, 580px" quality={85} loading="lazy" className="object-contain" />
              {trackLayers.toReversed().map(({ name, closed }) => (
                <Image
                  key={name}
                  src={`/plates/track-${name}.webp`}
                  alt=""
                  fill
                  sizes="(max-width: 1024px) 100vw, 580px"
                  quality={85}
                  loading="lazy"
                  className="track-layer object-contain"
                  style={{ "--closed": closed } as CSSProperties}
                />
              ))}
            </div>
            <figcaption className="mt-4 max-w-[60ch] text-pretty text-[0.95rem] leading-snug text-ink-muted">{tPlate("caption")}</figcaption>
          </figure>

          <dl>
            {skillsCategories.map(({ key, items }) => (
              <div key={key} className="grid gap-x-8 gap-y-1 border-t border-ink/20 py-5 sm:grid-cols-[12rem_1fr] md:py-6">
                <dt className="font-display text-display-sm">{t(`categories.${key}`)}</dt>
                <dd className="text-body-lg leading-snug">
                  {items.map((raw) => (t.has(`items.${raw}`) ? t(`items.${raw}`) : raw)).join(", ")}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
