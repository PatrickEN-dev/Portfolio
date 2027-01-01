"use client";

import { Pause, Play } from "lucide-react";
import { useTranslations } from "next-intl";
import { setMotionPaused, useMotionPaused } from "@/lib/motion";

/** Shows while a 3D figure moves, and stops everything that moves in the page. A circle, because it has to fit in the margin from tablets up. */
export default function FiguresPause() {
  const paused = useMotionPaused();
  const t = useTranslations("ui");
  const Icon = paused ? Play : Pause;

  return (
    <button
      type="button"
      onClick={() => setMotionPaused(!paused)}
      aria-label={t(paused ? "playFigures" : "pauseFigures")}
      className="area touch-target fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-[max(0.25rem,env(safe-area-inset-left))] min-[1408px]:left-5 z-40 hidden w-11 items-center justify-center rounded-full border border-espresso/15 bg-linen/90 text-espresso backdrop-blur-md transition-colors duration-300 ease-apple hover:text-caramel motion-safe:[[data-figures=moving]_&]:flex"
    >
      <Icon aria-hidden className="h-3.5 w-3.5" strokeWidth={2} />
    </button>
  );
}
