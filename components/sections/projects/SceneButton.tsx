"use client";

import { setMotionPaused, useMotionPaused } from "@/lib/motion";
import MotionButton from "./MotionButton";

/** For a window without a film: the scene behind it still needs a way to stop, while there is one. */
export default function SceneButton({ labels }: { labels: { play: string; pause: string } }) {
  const paused = useMotionPaused();

  return (
    <MotionButton
      playing={!paused}
      labels={labels}
      onToggle={() => setMotionPaused(!paused)}
      className="hidden motion-safe:[[data-stage]_&]:flex"
    />
  );
}
