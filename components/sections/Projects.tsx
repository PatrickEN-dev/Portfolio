import { getLocale, getTranslations } from "next-intl/server";
import { getProjectMedia, projects } from "@/lib/data";
import type { AppLocale } from "@/i18n/routing";
import SectionEyebrow from "@/components/ui/SectionEyebrow";
import ProjectAreas from "@/components/sections/projects/ProjectAreas";
import ProjectCard from "@/components/sections/projects/ProjectCard";

export default async function Projects() {
  const t = await getTranslations("projects");
  const tUi = await getTranslations("ui");
  const locale = (await getLocale()) as AppLocale;

  const cardLabels = {
    viewProject: tUi("viewProject"),
    repository: tUi("repository"),
    playFilm: tUi("playFilm"),
    pauseFilm: tUi("pauseFilm"),
    playScene: tUi("playScene"),
    pauseScene: tUi("pauseScene"),
  };

  return (
    <section id="projetos" className="area cv-auto relative px-6 md:px-12 pt-20 md:pt-40 pb-44 md:pb-72 text-espresso overflow-clip">
      <ProjectAreas />
      <div className="relative mx-auto w-full max-w-7xl">
        <div className="flex items-end justify-between gap-8 mb-28 md:mb-52">
          <div>
            <SectionEyebrow className="mb-4">{t("eyebrow")}</SectionEyebrow>
            <h2 className="font-display text-display-xl tracking-tightest">{t("title")}</h2>
            <p className="mt-3 md:mt-4 text-[0.95rem] sm:text-body-lg text-ink-muted">{t("intro")}</p>
          </div>
          <div className="hidden md:block font-mono text-sm uppercase tracking-widest text-ink-soft">
            {String(projects.length).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-40 md:gap-80">
          {projects.map((p, idx) => (
            <ProjectCard
              key={p.slug}
              project={p}
              media={{
                ...getProjectMedia(p, locale),
                filmDescription: p.film && t(`items.${p.msgKey}.film`),
              }}
              index={idx}
              total={projects.length}
              tagline={t(`items.${p.msgKey}.tagline`)}
              metric={t(`items.${p.msgKey}.metric`)}
              statusLabel={t(`status.${p.statusKey}`)}
              labels={cardLabels}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
