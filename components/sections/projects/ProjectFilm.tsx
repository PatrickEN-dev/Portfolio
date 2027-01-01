"use client";

import { useEffect, useRef, useState } from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { setMotionPaused, useMotionPaused } from "@/lib/motion";
import { cn } from "@/lib/utils";
import MotionButton from "./MotionButton";

type Props = {
  film: string;
  description: string;
  labels: { play: string; pause: string };
  onFail: () => void;
};

export default function ProjectFilm({ film, description, labels, onFail }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [size, setSize] = useState<"full" | "small" | null>(null);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const [asked, setAsked] = useState(false);
  const [started, setStarted] = useState(false);
  const paused = useMotionPaused();
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const wanted = reduced ? asked : !paused;

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    const player = new IntersectionObserver((entries) => setVisible(entries.at(-1)?.isIntersecting === true), { threshold: 0.45 });
    const loader = new IntersectionObserver((entries) => setNear(entries.at(-1)?.isIntersecting === true), { rootMargin: "60% 0px" });
    player.observe(element);
    loader.observe(element);
    return () => {
      player.disconnect();
      loader.disconnect();
    };
  }, []);

  useEffect(() => {
    // Ready before the visitor asks, because some browsers only play inside the tap. Nothing is downloaded until then.
    if (near) setSize((chosen) => chosen ?? (window.matchMedia("(max-width: 767px)").matches ? "small" : "full"));
  }, [near]);

  useEffect(() => {
    const element = video.current;
    if (!element || !size) return;
    if (!visible || !wanted) {
      element.pause();
      return;
    }
    element.play().catch((error: unknown) => {
      const refused = error instanceof DOMException && error.name === "NotAllowedError";
      if (!refused) return;
      setMotionPaused(true);
      setAsked(false);
    });
  }, [size, visible, wanted]);

  return (
    <>
      <video
        ref={video}
        aria-label={description}
        muted
        loop
        playsInline
        disablePictureInPicture
        disableRemotePlayback
        preload="none"
        onPlaying={() => setStarted(true)}
        className={cn(
          "absolute inset-0 h-full w-full object-contain transition-opacity duration-500 ease-apple",
          started ? "opacity-100" : "opacity-0",
        )}
      >
        {size && (
          <>
            <source src={`/films/${film}${size === "small" ? "-small" : ""}.webm`} type='video/webm; codecs="vp9"' />
            <source src={`/films/${film}.mp4`} type="video/mp4" onError={onFail} />
          </>
        )}
      </video>
      <MotionButton
        playing={wanted}
        labels={labels}
        onToggle={() => {
          setMotionPaused(wanted);
          setAsked(!wanted);
        }}
      />
    </>
  );
}
