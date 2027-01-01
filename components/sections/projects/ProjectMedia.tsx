"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { getTechIcon } from "@/lib/tech-icons";
import type { ProjectMeta } from "@/lib/types";
import ProjectFilm from "./ProjectFilm";
import ProjectStatusBadge from "./ProjectStatusBadge";
import SceneButton from "./SceneButton";

type Props = {
  project: ProjectMeta;
  media: { image?: string; film?: string; filmDescription?: string };
  statusLabel: string;
  labels: { playFilm: string; pauseFilm: string; playScene: string; pauseScene: string };
};

export default function ProjectMedia({ project, media, statusLabel, labels }: Props) {
  const [imgError, setImgError] = useState(false);
  const [filmError, setFilmError] = useState(false);

  const url = project.liveHref ?? project.repoHref;
  const displayUrl = useMemo(() => (url ? new URL(url).host : project.slug), [url, project.slug]);

  return (
    <div className="group/window relative overflow-hidden area-window rounded-2xl border border-espresso/15 bg-sand">
      <div className="flex items-center gap-1.5 px-4 py-2.5 bg-[color-mix(in_srgb,rgb(var(--c-linen)),rgb(var(--c-espresso))_5%)] border-b border-espresso/10">
        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-red-400/80" />
        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-yellow-400/80" />
        <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-emerald-500/80" />
        <span className="ml-2 sm:ml-3 truncate font-mono text-[0.75rem] uppercase tracking-wider text-ink-soft">
          {displayUrl}
        </span>
        <ProjectStatusBadge
          statusKey={project.statusKey}
          label={statusLabel}
          className="ml-auto shrink-0 whitespace-nowrap px-2 sm:px-3 shadow-none"
        />
      </div>

      <div className="relative aspect-[16/10] bg-sand">
        {media.image && !imgError ? (
          <Image
            src={media.image}
            alt={`Screenshot ${project.name}`}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 60vw, 720px"
            quality={80}
            loading="lazy"
            className="object-contain"
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 p-8 text-center bg-gradient-to-br from-[#2B4032] to-[#1C2B21]">
            <span className="font-display text-display-md text-[#E8EADB] tracking-tighter2 leading-none">
              {project.name}
            </span>
            <div className="flex items-center justify-center gap-3 text-[#A9BD9C]">
              {project.stack.slice(0, 5).map((t) => {
                const Icon = getTechIcon(t);
                return <Icon key={t} className="h-5 w-5" strokeWidth={1.5} />;
              })}
            </div>
          </div>
        )}
        {media.film && !filmError ? (
          <ProjectFilm
            film={media.film}
            description={media.filmDescription ?? project.name}
            labels={{ play: labels.playFilm, pause: labels.pauseFilm }}
            onFail={() => setFilmError(true)}
          />
        ) : (
          <SceneButton labels={{ play: labels.playScene, pause: labels.pauseScene }} />
        )}
      </div>
    </div>
  );
}
