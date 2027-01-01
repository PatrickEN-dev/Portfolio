import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { forYouKeys } from "@/lib/data";

export default async function ForYou() {
  const t = await getTranslations("forYou");

  return (
    <section className="wagon cv-auto relative [--tall:1950px] md:[--tall:1550px] lg:[--tall:1660px] xl:[--tall:calc(1572px_+_min(17.97vw,30rem))] pt-20 md:pt-32">
      <div className="column grid gap-x-8 gap-y-14 lg:grid-cols-12">
        <header className="lg:sticky lg:top-20 lg:col-span-5 lg:self-start">
          <h2 className="font-display text-display-lg lg:text-[clamp(3.2rem,5vw,4.7rem)] lg:leading-[0.95]">{t("title")}</h2>
          <p className="mt-5 max-w-[52ch] text-body-lg lg:max-w-[34ch]">{t("subtitle")}</p>
        </header>

        <div className="space-y-14 md:space-y-20 lg:col-span-6 lg:col-start-7">
          {forYouKeys.map((key) => (
            <article key={key}>
              <h3 className="max-w-[22ch] font-display text-display-md">{t(`items.${key}.scenario`)}</h3>
              <p className="mt-4 text-[clamp(1.15rem,1.5vw,1.35rem)] font-semibold leading-snug">{t(`items.${key}.evidence`)}</p>
              <p className="mt-3 text-[1.0625rem] leading-normal">{t(`items.${key}.quote`)}</p>
            </article>
          ))}
        </div>
      </div>

      {/* The yellow of the section is the side of a wagon: here are its frame, its hoppers and its wheels, over the night of Contact. */}
      <div aria-hidden className="relative mt-12 h-[clamp(10rem,17.97vw,30rem)] md:mt-16">
        <div className="absolute inset-x-0 bottom-0 top-[40%] bg-[rgb(16_27_48)]" />
        <Image src="/plates/wagon.webp" alt="" fill sizes="(max-width: 900px) 900px, 100vw" quality={85} loading="lazy" className="object-cover object-left" />
      </div>
    </section>
  );
}
