import { getTranslations } from "next-intl/server";
import ExperienceItem from "@/components/sections/experience/ExperienceItem";
import { experience } from "@/lib/data";
import { cn } from "@/lib/utils";

export default async function Experience() {
  const t = await getTranslations("experience");

  return (
    <section className="cv-auto relative [--tall:4800px] md:[--tall:4000px] lg:[--tall:calc(2370px_+_160vw)] xl:[--tall:calc(3315px_+_96vw)] overflow-hidden py-20 md:py-44">
      <div className="column">
        <h2 className="max-w-[14ch] font-display text-display-lg">{t("title")}</h2>
        <p className="mt-4 max-w-[60ch] text-body-lg text-ink-muted md:mt-5">{t("subtitle")}</p>
      </div>

      <ol className="mt-12 md:mt-16">
        {experience.map((entry, i) => (
          <li key={entry.key} className={cn(i > 0 && "mt-24 md:mt-36")}>
            <ExperienceItem
              entry={entry}
              company={t(`items.${entry.key}.company`)}
              role={t(`items.${entry.key}.role`)}
              period={t(`items.${entry.key}.period`)}
              bullets={(t.raw(`items.${entry.key}.bullets`) as string[]).map((_, bullet) =>
                t.rich(`items.${entry.key}.bullets.${bullet}`, { b: (result) => <strong className="font-bold text-accent">{result}</strong> }),
              )}
            />
          </li>
        ))}
      </ol>
    </section>
  );
}
