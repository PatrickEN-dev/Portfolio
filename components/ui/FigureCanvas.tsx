"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import type { FigureCopy } from "@/lib/figures/figure";
import { frames, type FigureName } from "@/lib/figures/frames";
import { cn } from "@/lib/utils";

type Props<Name extends FigureName> = { name: Name; copy: FigureCopy<Name>; className?: string };

/** The 3D is a chunk of its own, and it only travels when the visitor comes near one of the figures. */
export default function FigureCanvas<Name extends FigureName>({ name, copy, className }: Props<Name>) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let hide: (() => void) | undefined;
    let hasLeft = false;
    const show = async () => {
      const { showFigure } = await import("@/lib/figures/stage");
      if (hasLeft) return;
      hide = await showFigure(canvas, name, copy);
      if (hasLeft) hide();
    };
    const near = new IntersectionObserver(
      // A busy page gets several notices at once, and only the last ones know that it came near.
      (entries) => {
        if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
        near.disconnect();
        show().catch(() => {
          document.documentElement.dataset.figures = "off";
        });
      },
      { rootMargin: "75% 0px" },
    );
    near.observe(canvas);

    return () => {
      hasLeft = true;
      near.disconnect();
      hide?.();
    };
  }, [name, copy]);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={copy.label}
      style={{ "--frame": frames[name].join(" / ") } as CSSProperties}
      className={cn("pointer-events-none block aspect-[var(--frame)] h-auto w-full no-3d:hidden", className)}
    />
  );
}
