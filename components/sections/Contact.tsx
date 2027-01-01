import { getLocale, getTranslations } from "next-intl/server";
import CTAButton from "@/components/ui/CTAButton";
import Plate from "@/components/ui/Plate";
import { getContacts, getCvHref } from "@/lib/data";
import type { AppLocale } from "@/i18n/routing";

/** On a narrow phone the address breaks after the @, never inside a word. */
function Breakable({ children }: { children: string }) {
  const [before, after] = children.split("@");
  return after ? (
    <span>
      {before}@<wbr />
      {after}
    </span>
  ) : (
    children
  );
}

export default async function Contact() {
  const t = await getTranslations("contact");
  const tUi = await getTranslations("ui");
  const locale = (await getLocale()) as AppLocale;
  const contacts = getContacts(locale);

  return (
    // One pixel over the wagon: the seam falls on a fraction of a pixel and the page would show through it.
    <section className="cv-auto night relative -mt-px [--tall:900px] md:[--tall:calc(max(44rem,46vw)_+_92px)]">
      <div className="relative overflow-hidden">
        {/* Taller than the section, so that the lights of the village stay below the contacts. */}
        <Plate
          name="clock"
          sizes="(max-width: 767px) 147vw, max(100vw, 1625px)"
          reach="screen"
          captioned={false}
          frame="aspect-[4/3] md:aspect-auto md:h-[118%]"
          className="max-md:[&_img]:object-[92%_50%] max-md:[&_video]:object-[92%_50%] md:absolute md:inset-0 md:[&_button]:bottom-[15.3%] xl:[&_img]:object-[75%_50%] xl:[&_video]:object-[75%_50%]"
        />

        <div className="column relative flex flex-col pb-4 pt-10 md:pointer-events-none md:min-h-[max(44rem,46vw)] md:pb-16 md:pt-16 md:[&_a]:pointer-events-auto">
          <h2 className="max-w-[9ch] font-display text-display-xl">{t("closer")}</h2>
          <p className="mt-4 max-w-[46ch] text-body-lg text-ink/85">{t("subtitle")}</p>

          <dl className="mt-8 max-w-[36rem] md:mt-5">
            {contacts.map(({ key, href, value }) => (
              <div key={key} className="grid grid-cols-[4.5rem_1fr] items-baseline gap-x-2 sm:grid-cols-[6.5rem_1fr] sm:gap-x-5">
                <dt className="text-ink/90">{t(`labels.${key}`)}</dt>
                <dd className="min-w-0">
                  <a
                    href={href}
                    target={href.startsWith("http") ? "_blank" : undefined}
                    rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
                    className="touch-target inline-flex items-center text-[1.02rem] [overflow-wrap:anywhere] font-semibold sm:text-body-lg underline decoration-ink/35 decoration-2 underline-offset-[0.35em] transition-[color,text-decoration-color] duration-200 hover:text-sun hover:decoration-sun"
                  >
                    <Breakable>{value}</Breakable>
                  </a>
                </dd>
              </div>
            ))}
          </dl>

          <CTAButton href={getCvHref(locale)} external className="mt-9 self-start md:mt-6">
            {tUi("downloadCV")} (PDF)
          </CTAButton>
        </div>
      </div>

      <footer className="column flex flex-wrap items-center gap-x-8 gap-y-1 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6 text-ink/90">
        <span>{t("footer")}</span>
        <span>{t("footerRight")}</span>
        <a href="#top" className="touch-target inline-flex items-center underline decoration-ink/35 underline-offset-[0.35em] hover:text-sun sm:ml-auto">
          {tUi("backToTop")}
        </a>
      </footer>
    </section>
  );
}
