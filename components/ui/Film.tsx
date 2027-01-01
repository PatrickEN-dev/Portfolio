"use client";

import { useEffect, useRef, useState } from "react";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { setMotionPaused, useMotionPaused } from "@/lib/motion";
import { cn } from "@/lib/utils";
import MotionButton from "./MotionButton";

type Props = {
  /** Path in public/, without the ending: .webm, -small.webm and .mp4 stand side by side. */
  film: string;
  labels: { play: string; pause: string };
  loop?: boolean;
  /** Width in pixels of the -small file. */
  smallWidth?: number;
  className?: string;
  button?: "below" | "over";
  buttonClassName?: string;
};

type MaybeSavingData = { connection?: { saveData?: boolean } };

const VISIBLE = 0.45;
const STEPS = Array.from({ length: 21 }, (_, i) => i / 20);

/** A silent film over its picture. The picture carries the description, so the film is hidden from screen readers. */
export default function Film({ film, labels, loop = true, smallWidth = 960, className, button = "below", buttonClassName }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [size, setSize] = useState<"full" | "small" | null>(null);
  const [near, setNear] = useState(false);
  const [visible, setVisible] = useState(false);
  const [onRequest, setOnRequest] = useState(false);
  const [asked, setAsked] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [played, setPlayed] = useState(false);
  const [ended, setEnded] = useState(false);
  const [failed, setFailed] = useState(false);
  const paused = useMotionPaused();
  const reduced = useMediaQuery("(prefers-reduced-motion: reduce)");
  const wanted = !paused && (asked || !(reduced || onRequest));
  const playing = wanted && !ended;

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    if ((navigator as MaybeSavingData).connection?.saveData) setOnRequest(true);
    const player = new IntersectionObserver(
      (entries) => {
        const last = entries.at(-1);
        // Of the film or of the screen, the smaller: on a phone lying down a scene is taller than the screen.
        setVisible(!!last?.isIntersecting && last.intersectionRect.height >= VISIBLE * Math.min(last.boundingClientRect.height, window.innerHeight));
      },
      { threshold: STEPS },
    );
    const loader = new IntersectionObserver((entries) => setNear(entries.at(-1)?.isIntersecting === true), { rootMargin: "60% 0px" });
    player.observe(element);
    loader.observe(element);
    return () => {
      player.disconnect();
      loader.disconnect();
    };
  }, []);

  useEffect(() => {
    const element = video.current;
    if (!near || !element) return;
    // Ready before the visitor asks, because some browsers only play inside the tap. Nothing is downloaded until then.
    // The wait is for who jumps across the page, which brings every scene near for an instant.
    const stay = setTimeout(() => {
      const isSmall = window.matchMedia("(max-width: 767px), (max-height: 500px) and (pointer: coarse)").matches || element.clientWidth * window.devicePixelRatio <= smallWidth;
      setSize((chosen) => chosen ?? (isSmall ? "small" : "full"));
    }, 300);
    return () => clearTimeout(stay);
  }, [near, smallWidth]);

  useEffect(() => {
    if (paused) setAsked(false);
  }, [paused]);

  useEffect(() => {
    const element = video.current;
    if (!element || !size) return;
    if (!visible || !wanted) {
      element.pause();
      return;
    }
    // play() on a film that ended starts it again, and only its own button may ask for that.
    if (element.ended && !asked) return;
    element.play().catch((error: unknown) => {
      const refused = error instanceof DOMException && error.name === "NotAllowedError";
      if (!refused) return;
      setOnRequest(true);
      setAsked(false);
    });
  }, [size, visible, wanted, asked]);

  if (failed) return null;

  return (
    <>
      <video
        ref={video}
        aria-hidden
        muted
        loop={loop}
        playsInline
        disablePictureInPicture
        disableRemotePlayback
        // The first frame takes the place of the picture before both come on the screen: nothing jumps when the film starts.
        preload={size && near && wanted ? "auto" : "none"}
        onLoadedData={() => setLoaded(true)}
        onPlaying={() => {
          setPlayed(true);
          setEnded(false);
        }}
        onEnded={() => {
          setEnded(true);
          setAsked(false);
        }}
        className={cn(
          "absolute inset-0 h-full w-full transition-opacity duration-300 ease-apple",
          played || (loaded && wanted) ? "opacity-100" : "opacity-0",
          className ?? "object-cover",
        )}
      >
        {size && (
          <>
            <source src={`${film}${size === "small" ? "-small" : ""}.webm`} type='video/webm; codecs="vp9"' />
            <source src={`${film}.mp4`} type="video/mp4" onError={() => setFailed(true)} />
          </>
        )}
      </video>
      <MotionButton
        playing={playing}
        labels={labels}
        place={button}
        className={buttonClassName}
        onToggle={() => {
          setMotionPaused(playing);
          setAsked(!playing);
        }}
      />
    </>
  );
}
