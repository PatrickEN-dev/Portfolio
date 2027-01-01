"use client";

import { useState } from "react";
import Image from "next/image";
import Film from "@/components/ui/Film";
import type { ProjectMeta } from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  project: ProjectMeta;
  media: { image?: string; film?: string; filmDescription?: string };
  labels: { playFilm: string; pauseFilm: string };
  sizes: string;
  className?: string;
};

export default function ProjectMedia({ project, media, labels, sizes, className }: Props) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className={cn("group/window relative aspect-[16/10] bg-band max-md:-mx-6 md:rounded-md", className)}>
      {media.image && !imgError ? (
        <Image
          src={media.image}
          alt={media.filmDescription ?? project.name}
          fill
          sizes={sizes}
          quality={80}
          loading="lazy"
          className="object-contain md:rounded-md"
          onError={() => setImgError(true)}
        />
      ) : (
        <div className="absolute inset-0 flex items-end p-7 md:p-10">
          <span className="font-display text-display-xl">{project.name}</span>
        </div>
      )}
      {media.film && (
        <Film
          film={`/films/${media.film}`}
          labels={{ play: labels.playFilm, pause: labels.pauseFilm }}
          className="object-contain md:rounded-md"
          buttonClassName="max-md:right-6"
        />
      )}
    </div>
  );
}
