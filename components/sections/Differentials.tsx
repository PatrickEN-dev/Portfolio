import Image from "next/image";
import { getTranslations } from "next-intl/server";
import Plate from "@/components/ui/Plate";
import { profile } from "@/lib/data";
import type { DifferentialKey } from "@/lib/types";
import { cn } from "@/lib/utils";

/** The two scenes stand side by side, whole: cut at the side, the wagon that comes back would leave the picture. */
const PAIR = [
  { key: "product", plate: "turntable" },
  { key: "production", plate: "buffers" },
] as const;

export default async function Differentials() {
  const t = await getTranslations("differentials");

  const title = (key: DifferentialKey, large = false) => (
    <h3 className={cn("font-display", large ? "text-display-md" : "text-display-sm")}>{t(`items.${key}.title`)}</h3>
  );
  const words = (key: DifferentialKey) => (
    <>
      <p className="text-body-lg leading-snug">{t(`items.${key}.summary`)}</p>
      <p className="mt-3 text-[1.0625rem] leading-normal text-ink-muted">{t(`items.${key}.body`)}</p>
    </>
  );

  return (
    <section className="cv-auto relative [--tall:2490px] md:[--tall:1510px] lg:[--tall:1400px] xl:[--tall:1480px] pb-20 md:pb-44">
      <div className="column">
        <h2 className="font-display text-display-lg">{t("title")}</h2>

        <div className="mt-10 grid gap-x-8 gap-y-16 md:mt-14 md:grid-cols-2 md:grid-rows-[auto_auto_auto] md:gap-y-0">
          {PAIR.map(({ key, plate }) => (
            <article key={key} className="grid gap-y-5 md:row-span-3 md:grid-rows-subgrid">
              {title(key)}
              <Plate name={plate} sizes="(max-width: 767px) 100vw, (max-width: 1280px) 50vw, 590px" />
              <div className="max-w-[56ch] md:mt-3">{words(key)}</div>
            </article>
          ))}
        </div>

        <div className="mt-16 grid gap-x-14 gap-y-10 md:mt-28 md:grid-cols-[1fr_2fr]">
          <div className="relative aspect-[5/4] overflow-hidden bg-band md:aspect-[3/4] md:self-start lg:aspect-[4/5]">
            <Image
              src={profile.headshot}
              alt={profile.shortName}
              fill
              sizes="(max-width: 767px) 100vw, 380px"
              quality={80}
              loading="lazy"
              className="object-cover object-[50%_22%] saturate-[.9] md:object-center"
            />
          </div>
          <div className="space-y-12">
            <div className="max-w-[56ch] space-y-3">
              {title("leadership", true)}
              <div>{words("leadership")}</div>
            </div>
            <div className="grid gap-x-14 gap-y-12 lg:grid-cols-2">
              {(["architecture", "ai"] as const).map((key) => (
                <div key={key} className="space-y-3">
                  {title(key)}
                  <div>{words(key)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
