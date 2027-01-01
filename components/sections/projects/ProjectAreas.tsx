"use client";

import { useEffect, useRef } from "react";
import type { openStage as OpenStageFunction } from "@/lib/scenes/stage";

type OpenStage = typeof OpenStageFunction;

const HALF_WAY = 300;

/**
 * The area is the last project whose top has passed the middle of the screen. It depends only on the position, so it is
 * right after any jump, and the section after the projects brings the colours of the page back.
 */
function followAreas(section: HTMLElement): () => void {
  const root = document.documentElement;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  const marks = [...section.querySelectorAll<HTMLElement>("[data-project]"), section.nextElementSibling].filter(
    (mark): mark is HTMLElement => mark instanceof HTMLElement,
  );
  const browserBars = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')].map((meta) => ({
    meta,
    own: meta.content,
  }));
  const passed = new Set<Element>();
  let timer = 0;

  const set = (name: "wall" | "area", area: string | undefined) => {
    if (area) root.dataset[name] = area;
    else delete root.dataset[name];
  };

  const paintBrowserBars = () => {
    const wall = getComputedStyle(root).getPropertyValue("--wall").trim().split(" ").join(", ");
    for (const { meta, own } of browserBars) meta.content = root.dataset.wall ? `rgb(${wall})` : own;
  };

  const paintWall = (area: string | undefined) => {
    set("wall", area);
    paintBrowserBars();
  };

  const swapTokens = (area: string | undefined) => {
    root.dataset.swap = "";
    set("area", area);
    requestAnimationFrame(() => requestAnimationFrame(() => delete root.dataset.swap));
  };

  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        if (isIntersecting) passed.add(target);
        else passed.delete(target);
      }
      const area = marks.findLast((mark) => passed.has(mark))?.dataset.project;
      if (area === root.dataset.wall) return;
      paintWall(area);
      window.clearTimeout(timer);
      if (still.matches) swapTokens(area);
      else timer = window.setTimeout(swapTokens, HALF_WAY, area);
    },
    { rootMargin: "99999px 0px -50% 0px" },
  );
  for (const mark of marks) observer.observe(mark);
  const themeChanged = new MutationObserver(paintBrowserBars);
  themeChanged.observe(root, { attributes: true, attributeFilter: ["class"] });

  return () => {
    observer.disconnect();
    themeChanged.disconnect();
    window.clearTimeout(timer);
    paintWall(undefined);
    set("area", undefined);
  };
}

/** The scenes are a chunk of their own, and it only travels when the visitor comes near the section. */
function loadScenesNear(section: HTMLElement, stage: Omit<Parameters<OpenStage>[0], "section">): () => void {
  let close: (() => void) | undefined;
  let left = false;
  const near = new IntersectionObserver(
    (entries) => {
      if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
      near.disconnect();
      import("@/lib/scenes/stage").then(({ openStage }) => {
        if (!left) close = openStage({ section, ...stage });
      }, () => {});
    },
    { rootMargin: "100% 0px" },
  );
  near.observe(section);

  return () => {
    left = true;
    near.disconnect();
    close?.();
  };
}

export default function ProjectAreas() {
  const wall = useRef<HTMLDivElement>(null);
  const door = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const section = wall.current?.closest("section");
    if (!section || !wall.current || !door.current || !canvas.current) return;
    const stopFollowing = followAreas(section);
    const closeScenes = loadScenesNear(section, { wall: wall.current, door: door.current, canvas: canvas.current });
    return () => {
      stopFollowing();
      closeScenes();
    };
  }, []);

  return (
    <div aria-hidden className="absolute inset-0">
      <div ref={wall} className="area-wall absolute inset-0" />
      <canvas ref={canvas} className="sticky top-0 block h-screen w-full opacity-0 transition-opacity duration-700 supports-[height:100lvh]:h-[100lvh]" />
      <div ref={door} className="area-door absolute inset-x-0 top-0" />
      <div className="area-door absolute inset-x-0 bottom-0 rotate-180" />
    </div>
  );
}
