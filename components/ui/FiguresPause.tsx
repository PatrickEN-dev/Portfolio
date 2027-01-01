"use client";

import { Pause, Play } from "lucide-react";
import { useTranslations } from "next-intl";
import { setMotionPaused, useMotionPaused } from "@/lib/motion";

/** Shows while a 3D figure is on the screen, and stops everything that moves in the page. */
export default function FiguresPause() {
  const paused = useMotionPaused();
  const t = useTranslations("ui");
  const Icon = paused ? Play : Pause;

  return (
    <button
      type="button"
      onClick={() => setMotionPaused(!paused)}
      className="area touch-target fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] left-[max(1.25rem,env(safe-area-inset-left))] z-40 hidden items-center gap-2 rounded-full border border-espresso/15 bg-linen/90 px-4 text-[0.8rem] font-medium text-espresso backdrop-blur-md transition-colors duration-300 ease-apple hover:text-caramel motion-safe:[[data-figures=moving]_&]:flex"
    >
      <Icon aria-hidden className="h-3.5 w-3.5" strokeWidth={2} />
      {t(paused ? "playFigures" : "pauseFigures")}
    </button>
  );
}
