import { getLocale, getTranslations } from "next-intl/server";
import { getProjectMedia, projects } from "@/lib/data";
import type { AppLocale } from "@/i18n/routing";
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
  };

  return (
    <section id="projetos" className="night cv-auto relative [--tall:4350px] md:[--tall:4000px] lg:[--tall:calc(1030px_+_316vw)] xl:[--tall:calc(3775px_+_105.3vw)] overflow-hidden py-20 md:pb-28 md:pt-44">
      <div className="column">
        <h2 className="font-display text-display-xl">{t("title")}</h2>
        <p className="mt-4 text-body-lg text-ink-muted md:mt-5">{t("intro")}</p>
      </div>

      <div className="mt-12 space-y-24 md:mt-14 md:space-y-44">
        {projects.map((p) => (
          <ProjectCard
            key={p.slug}
            project={p}
            media={{
              ...getProjectMedia(p, locale),
              filmDescription: p.film && t(`items.${p.msgKey}.film`),
            }}
            tagline={t(`items.${p.msgKey}.tagline`)}
            metric={t(`items.${p.msgKey}.metric`)}
            statusLabel={t(`status.${p.statusKey}`)}
            labels={cardLabels}
          />
        ))}
      </div>
    </section>
  );
}
