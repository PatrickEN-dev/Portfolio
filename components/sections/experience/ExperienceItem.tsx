import type { ReactNode } from "react";
import Plate from "@/components/ui/Plate";
import PlateBeside from "@/components/ui/PlateBeside";
import type { ExperienceMeta } from "@/lib/types";
import { cn } from "@/lib/utils";

type Props = {
  entry: ExperienceMeta;
  company: string;
  role: string;
  period: string;
  bullets: ReactNode[];
};

/** The name, the result that the scene shows, the scene and the rest. `left` and `right` put the scene beside all of it. */
export default function ExperienceItem({ entry, company, role, period, bullets }: Props) {
  const { plate, layout, stack, shows } = entry;
  const isBeside = layout === "left" || layout === "right";

  const name = (
    <div>
      <h3 className="font-display text-display-md">{company}</h3>
      <p className={cn("mt-2 flex flex-wrap items-baseline gap-x-3 text-body-lg", isBeside && "flex-col")}>
        <span className="font-semibold">{role}</span>
        <span className={cn("text-ink-muted", isBeside ? "text-base" : "max-sm:basis-full")}>{period}</span>
      </p>
    </div>
  );
  const result = <p className="text-pretty font-display text-[clamp(1.35rem,1.9vw,1.75rem)] font-semibold leading-[1.16]">{bullets[shows]}</p>;

  const rest = (
    <>
      <ul className={cn("grid gap-y-4", !isBeside && "gap-x-14 md:grid-cols-2 md:gap-y-5")}>
        {bullets.map(
          (bullet, i) =>
            i !== shows && (
              <li key={i} className="max-w-[58ch] text-[1.0625rem] leading-normal text-ink-muted">
                {bullet}
              </li>
            ),
        )}
      </ul>
      <p className="mt-5 text-ink-muted">{stack.join(", ")}</p>
    </>
  );

  if (isBeside) {
    return (
      <div className="column">
        <PlateBeside
          name={plate}
          side={layout}
          sizes={layout === "left" ? "(max-width: 767px) 100vw, (max-width: 1280px) 60vw, 740px" : "(max-width: 767px) 100vw, (max-width: 1280px) 45vw, 540px"}
          frame={layout === "right" ? "aspect-[var(--shape)] md:aspect-square" : undefined}
          className={layout === "left" ? "md:grid-cols-[1.45fr_1fr]" : "md:grid-cols-[1fr_0.86fr] md:gap-x-20"}
          heading={
            <div className="space-y-5">
              {name}
              {result}
            </div>
          }
        >
          {rest}
        </PlateBeside>
      </div>
    );
  }

  return (
    <>
      <div className="column grid items-end gap-x-14 gap-y-4 md:grid-cols-2">
        {name}
        {result}
      </div>
      <div className={cn("mt-6 md:mt-8", layout === "wide" && "column")}>
        <Plate
          name={plate}
          sizes={layout === "wide" ? "(max-width: 1280px) 100vw, 1180px" : "100vw"}
          reach={layout === "bleed" ? "screen" : undefined}
          frame="aspect-[4/3] sm:aspect-[var(--shape)]"
          className={cn(plate === "warmup" && "max-sm:[&_img]:object-[38%_50%] max-sm:[&_video]:object-[38%_50%]")}
        />
      </div>
      <div className="column mt-7 md:mt-10">{rest}</div>
    </>
  );
}
