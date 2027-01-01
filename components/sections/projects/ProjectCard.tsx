import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import type { ProjectMeta } from "@/lib/types";
import CTAButton from "@/components/ui/CTAButton";
import Plate from "@/components/ui/Plate";
import PlateBeside from "@/components/ui/PlateBeside";
import ProjectMedia from "./ProjectMedia";

type Props = {
  project: ProjectMeta;
  media: ComponentProps<typeof ProjectMedia>["media"];
  tagline: string;
  metric: string;
  statusLabel: string;
  labels: { viewProject: string; repository: string } & ComponentProps<typeof ProjectMedia>["labels"];
};

const WINDOWS = {
  full: { columns: "", media: "", sizes: "(max-width: 1280px) 100vw, 1184px" },
  left: { columns: "md:grid-cols-[2fr_1fr]", media: "md:-order-1", sizes: "(max-width: 767px) 100vw, (max-width: 1280px) 64vw, 760px" },
  right: { columns: "md:grid-cols-[1fr_1.4fr]", media: "", sizes: "(max-width: 767px) 100vw, (max-width: 1280px) 56vw, 660px" },
} as const;

/** The name and its result, the scene, and the product in use. Without a public picture, the scene stands beside the text. */
export default function ProjectCard({ project, media, tagline, metric, statusLabel, labels }: Props) {
  const { plate, layout } = project;
  const status = [statusLabel, project.year].filter(Boolean).join(", ");

  const details = (
    <div>
      <p className="text-ink-muted">{project.stack.join(", ")}</p>
      {(project.liveHref || project.repoHref) && (
        <div className="mt-3 flex flex-wrap items-center gap-x-8">
          {project.liveHref && (
            <CTAButton href={project.liveHref} variant="link" external>
              {labels.viewProject}
            </CTAButton>
          )}
          {project.repoHref && (
            <CTAButton href={project.repoHref} variant="link" external>
              {labels.repository}
            </CTAButton>
          )}
        </div>
      )}
    </div>
  );

  if (layout === "beside") {
    return (
      <article className="column">
        <PlateBeside
          name={plate}
          side="right"
          sizes="(max-width: 767px) 100vw, (max-width: 1280px) 60vw, 720px"
          className="md:grid-cols-[1fr_1.55fr]"
          heading={
            <>
              <h3 className="font-display text-display-md">{project.name}</h3>
              <p className="mt-2 text-ink-muted">{status}</p>
              <p className="mt-4 font-display text-display-sm text-accent">{metric}</p>
            </>
          }
        >
          <div className="space-y-5">
            <p className="text-body-lg">{tagline}</p>
            {details}
          </div>
        </PlateBeside>
      </article>
    );
  }

  const isEdge = layout === "edge";
  const view = WINDOWS[project.window ?? "right"];

  return (
    <article>
      <div className="column flex flex-col gap-x-10 gap-y-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h3 className="font-display text-display-md">{project.name}</h3>
          <p className="mt-2 text-ink-muted">{status}</p>
        </div>
        <p className="font-display text-display-sm text-accent md:text-right">{metric}</p>
      </div>

      <Plate
        name={plate}
        sizes={isEdge ? "(max-width: 767px) 100vw, 92vw" : "100vw"}
        reach={isEdge ? "right" : "screen"}
        frame="aspect-[4/3] sm:aspect-[var(--shape)]"
        className={cn("mt-6 md:mt-8", plate === "mail" && "max-sm:[&_img]:object-[12%_50%] max-sm:[&_video]:object-[12%_50%]", isEdge && "md:ml-[max(3rem,calc(50%-37rem))]")}
      />

      <div className={cn("column mt-8 grid items-start gap-x-14 gap-y-8 md:mt-11", view.columns)}>
        <div className={cn("min-w-0", project.window === "full" ? "grid gap-x-14 gap-y-5 md:grid-cols-[1.55fr_1fr]" : "space-y-5")}>
          <p className="text-body-lg">{tagline}</p>
          {details}
        </div>
        <ProjectMedia project={project} media={media} labels={labels} sizes={view.sizes} className={view.media} />
      </div>
    </article>
  );
}
