import { isMotionPaused, onMotionChange } from "@/lib/motion";
import { scenes } from "./catalog";
import { clamp, ease, mix } from "./math";
import { origin } from "./placing";
import type { Box, Place, Scene } from "./scene";
import { openWorkshop, type Rgb, type View } from "./workshop";

const FOLD_MS = 300;
const STAND_MS = 700;
/** The table is further away than the card, so it scrolls a little slower. */
const DRIFT = 0.94;
const CHECK_MS = 1500;
const SLOW_FRAME_MS = 21;
const HOPELESS_FRAME_MS = 60;
const LOWEST_PIXEL_RATIO = 0.75;
/** The wall glides so softly at first that some frames in a row look the same. */
const STILL_FRAMES_BEFORE_SLEEP = 60;

type Card = {
  element: HTMLElement;
  slug: string;
  scene: Scene;
  /** From the top of the section. */
  middle: number;
  /** Where the wall changes again. */
  nextTop: number;
  place: Place | null;
};

const screenDensity = () => Math.min(window.devicePixelRatio || 1, 2);

type Stage = { section: HTMLElement; wall: HTMLElement; door: HTMLElement; canvas: HTMLCanvasElement };

/** Offsets, because the cards arrive with a transform that must not count. */
function boxIn(section: HTMLElement, element: HTMLElement): Box {
  let left = 0;
  let top = 0;
  for (let e: Element | null = element; e instanceof HTMLElement && e !== section; e = e.offsetParent) {
    left += e.offsetLeft;
    top += e.offsetTop;
  }
  return { left, top, right: left + element.offsetWidth, bottom: top + element.offsetHeight };
}

function toRgb(color: string): Rgb {
  const [red = 0, green = 0, blue = 0] = (color.match(/[\d.]+/g) ?? []).map((value) => Number(value) / 255);
  return [red, green, blue];
}

/**
 * Half the pixels when frames are slow. If that changes nothing the limit is elsewhere, such as a battery saver, and they
 * come back for good. Returns false when this machine cannot draw the scene at all.
 */
function watchPace(view: View) {
  let times: number[] = [];
  let total = 0;
  let slow = 0;
  let sharp = 0;
  let isSettled = false;
  return (passed: number): boolean => {
    if (isSettled) return true;
    times.push(passed);
    total += passed;
    if (total < CHECK_MS) return true;
    const median = times.sort((a, b) => a - b)[times.length >> 1] ?? 0;
    times = [];
    total = 0;
    if (median > HOPELESS_FRAME_MS) {
      if (view.pixelRatio <= LOWEST_PIXEL_RATIO) return false;
      view.pixelRatio = LOWEST_PIXEL_RATIO;
    } else if (slow && median > slow * 0.85) {
      view.pixelRatio = sharp;
      isSettled = true;
    } else if (median > SLOW_FRAME_MS && view.pixelRatio > LOWEST_PIXEL_RATIO) {
      slow = median;
      sharp = view.pixelRatio;
      view.pixelRatio = Math.max(LOWEST_PIXEL_RATIO, sharp * 0.7);
    } else {
      slow = 0;
    }
    return true;
  };
}

/** Draws the scene of the current area behind its card. Without WebGL2 the wall under the canvas keeps its flat colour. */
export function openStage({ section, wall, door, canvas }: Stage): () => void {
  const paint = openWorkshop(canvas);
  if (!paint) return () => {};

  const root = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const view: View = { width: 0, height: 0, pixelRatio: 1, sin: 1, cos: 0, wall: [1, 1, 1], accent: [0, 0, 0] };
  const pace = watchPace(view);
  const cards = [...section.querySelectorAll<HTMLElement>("[data-project]")].flatMap((element): Card[] => {
    const slug = element.dataset.project ?? "";
    const scene = scenes[slug];
    return scene ? [{ element, slug, scene, middle: 0, nextTop: 0, place: null }] : [];
  });
  const heading = section.querySelector("h2")?.parentElement?.parentElement;

  let base = 0;
  let sectionHeight = 0;
  let density = 0;
  let isStale = false;

  const measure = () => {
    base = section.getBoundingClientRect().top + window.scrollY;
    sectionHeight = section.offsetHeight;
    view.width = canvas.clientWidth;
    view.height = canvas.clientHeight;
    if (density !== screenDensity()) view.pixelRatio = density = screenDensity();
    const ceiling = heading ? boxIn(section, heading).bottom : 0;
    const floor = sectionHeight - door.offsetHeight;
    const boxes = cards.map(({ element }) => boxIn(section, element));
    const list = cards[0]?.element.parentElement;
    const gap = list ? parseFloat(getComputedStyle(list).rowGap) || 0 : 0;

    cards.forEach((card, i) => {
      const box = boxes[i];
      const [windowBox, textBox] = [...card.element.children].flatMap((child) =>
        child instanceof HTMLElement ? [boxIn(section, child)] : [],
      );
      if (!box || !windowBox || !textBox) return;
      const middle = (box.top + box.bottom) / 2;
      const fromMiddle = ({ left, right, top, bottom }: Box): Box => ({ left, right, top: top - middle, bottom: bottom - middle });
      const text = fromMiddle(textBox);
      const frame = fromMiddle(windowBox);
      const over = box.top - middle;
      const under = box.bottom - middle;
      const stacked = text.top >= frame.bottom;
      // The neighbour is folded by then, so more than half of the space between two cards is free. On a phone the card is
      // taller than the screen, and the miniatures take all they may.
      const most = gap * 0.72;
      const room = stacked ? most : clamp((view.height - under + over) / 2, gap * 0.5, most);
      const top = Math.max(over - room, ceiling - middle);
      const sin = Math.sin(card.scene.tilt);
      card.middle = middle;
      card.nextTop = boxes[i + 1]?.top ?? sectionHeight;
      card.place = {
        width: view.width,
        top,
        bottom: Math.min(under + room, floor - middle),
        over,
        under,
        window: frame,
        text,
        stacked,
        size: clamp(Math.min((over - top) / 200, view.width / 700), 0.5, 1.25),
        depth: (pixels) => pixels / sin,
      };
    });
  };

  /** CSS moves the colours of the wall, for the light and the dark theme, and the scene only follows. */
  const readWall = () => {
    const { backgroundColor, color } = getComputedStyle(wall);
    view.wall = toRgb(backgroundColor);
    view.accent = toRgb(color);
  };

  /** standing goes from 0, folded, to 1. */
  const show = (card: Card | undefined, seconds: number, standing: number) => {
    if (card?.place) {
      // The canvas is sticky: it follows the screen inside the section and stops at both ends.
      const scrolled = window.scrollY - base;
      const held = clamp(scrolled, 0, Math.max(0, sectionHeight - view.height));
      const eye = scrolled + view.height / 2;
      const still = reduced.matches;
      const away = (card.middle - eye) / view.height;
      const nextIsFar = still ? 1 : ease((card.nextTop - eye) / view.height / 0.32);
      const rise = standing * mix(0.4, 1, nextIsFar);
      const centre = view.height / 2 + (card.middle - eye) * (still ? 1 : DRIFT) + scrolled - held;
      view.sin = Math.sin(card.scene.tilt);
      view.cos = Math.cos(card.scene.tilt);
      origin(0, 0, centre / view.sin, (x) => ease(rise * 1.5 - (0.5 * x) / view.width));
      card.scene.build(still ? card.scene.pose : seconds - away * 3, card.place);
    }
    paint(view);
  };

  const wanted = () => cards.find(({ slug }) => slug === root.dataset.wall);

  let isNear = false;
  let frame = 0;
  let last = 0;
  let seconds = 0;
  let standing = 0;
  let shown: Card | undefined;
  let lastPicture = "";
  let stillFrames = 0;

  const tick = (now: number) => {
    frame = 0;
    if (!isNear || document.hidden || stillFrames > STILL_FRAMES_BEFORE_SLEEP) {
      last = 0;
      return;
    }
    const passed = last ? now - last : 0;
    last = now;
    if (passed && !pace(passed)) {
      close();
      return;
    }
    if (isStale || density !== screenDensity()) {
      isStale = false;
      measure();
    }
    readWall();

    if (reduced.matches) {
      shown = wanted();
      standing = 1;
    } else if (shown === wanted()) {
      standing = Math.min(1, standing + passed / STAND_MS);
    } else {
      standing -= passed / FOLD_MS;
      if (standing <= 0 || !shown) {
        shown = wanted();
        standing = 0;
        seconds = shown?.scene.pose ?? seconds;
      }
    }
    if (!isMotionPaused() && !reduced.matches) seconds += Math.min(passed, 60) / 1000;

    // The same picture is never painted twice, and the loop sleeps when nothing changes: under the title, after the last
    // card, while the motion is paused and with reduced motion.
    const { width, height, pixelRatio } = view;
    const pose = shown ? [shown.slug, seconds, standing, window.scrollY - base] : [];
    const picture = [...view.wall, width, height, pixelRatio, ...pose].join();
    if (picture === lastPicture) stillFrames++;
    else {
      stillFrames = 0;
      show(shown, seconds, Math.max(0, standing));
    }
    lastPicture = picture;
    canvas.style.opacity = "1";
    frame = requestAnimationFrame(tick);
  };

  const wake = () => {
    stillFrames = 0;
    if (!frame) frame = requestAnimationFrame(tick);
  };

  const resized = new ResizeObserver(() => {
    isStale = true;
    wake();
  });
  const near = new IntersectionObserver(([entry]) => {
    isNear = entry?.isIntersecting ?? false;
    wake();
  });
  const wallChanged = new MutationObserver(wake);
  const followScroll = () => isNear && wake();
  const stopFollowingMotion = onMotionChange(wake);

  measure();
  // The section does not know the height of the screen, nor what grows above it.
  for (const element of [section, canvas, document.body]) resized.observe(element);
  near.observe(section);
  wallChanged.observe(root, { attributes: true, attributeFilter: ["data-wall", "class"] });
  document.addEventListener("visibilitychange", wake);
  window.addEventListener("scroll", followScroll, { passive: true });
  reduced.addEventListener("change", wake);

  const close = () => {
    cancelAnimationFrame(frame);
    canvas.style.opacity = "";
    canvas.removeEventListener("webglcontextlost", leave);
    delete section.dataset.stage;
    stopFollowingMotion();
    resized.disconnect();
    near.disconnect();
    wallChanged.disconnect();
    document.removeEventListener("visibilitychange", wake);
    window.removeEventListener("scroll", followScroll);
    reduced.removeEventListener("change", wake);
  };
  // A lost canvas is opaque white, and the light text of a dark area would vanish on it.
  const leave = () => {
    canvas.style.display = "none";
    close();
  };
  canvas.addEventListener("webglcontextlost", leave);
  section.dataset.stage = "";
  return close;
}
