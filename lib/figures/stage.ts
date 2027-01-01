import { isMotionPaused, onMotionChange } from "@/lib/motion";
import { watchPace } from "@/lib/scenes/pace";
import { aim } from "./camera";
import { catalog } from "./catalog";
import type { Figure, FigureCopy } from "./figure";
import type { FigureName } from "./frames";
import { createKit } from "./kit";
import { printSheet, setTypeface, type Spot } from "./sheet";
import { openStudio, type Wire } from "./studio";

/** How much of a figure is on the screen when it is drawn, and when its story starts: it is told once, so it has to be seen. */
const ON_SCREEN = 0.12;
const IN_SIGHT = 0.45;
const LONGEST_FRAME_MS = 50;

type Studio = NonNullable<Awaited<ReturnType<typeof openStudio>>>;
type Props = { sheet: WebGLTexture; spots: Record<string, Spot>; wires: unknown; made: Wire[] };

type Place = {
  canvas: HTMLCanvasElement;
  pen: CanvasRenderingContext2D;
  figure: Figure;
  copy: FigureCopy;
  width: number;
  height: number;
  seconds: number;
  isOnScreen: boolean;
  hasStarted: boolean;
  props: Props | null;
  lastPicture: string;
};

/** On a plain screen it draws more pixels than it shows, and the edges come out smooth. */
const density = () => Math.min(2, Math.max(1.5, window.devicePixelRatio || 1));

function openStage(opened: Studio) {
  let studio = opened;
  const kit = createKit();
  const root = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const view = { pixelRatio: density() };
  const pace = watchPace(view);
  const places: Place[] = [];
  let isTooSlow = false;
  let isReopening = false;
  let frame = 0;
  let last = 0;

  const prepare = (figure: Figure, copy: FigureCopy): Props => {
    const made: Wire[] = [];
    const { canvas, spots } = printSheet(figure.prints?.(copy) ?? {});
    const wires = figure.wires?.((path, radius) => {
      const wire = studio.makeWire(path, radius);
      made.push(wire);
      return wire;
    });
    return { sheet: studio.makeSheet(canvas), spots, wires, made };
  };

  const forget = (place: Place) => {
    if (place.props) studio.forget(place.props.sheet, place.props.made);
    place.props = null;
  };

  /** The same picture is never drawn twice. Returns whether this one is new. */
  const draw = (place: Place, seconds: number): boolean => {
    const { pen, figure, copy, width, height } = place;
    const isDark = figure.isAlwaysDark === true || root.classList.contains("dark");
    const picture = [isDark, width, height, view.pixelRatio, seconds].join();
    if (!width || !height || picture === place.lastPicture) return false;
    place.lastPicture = picture;
    place.props ??= prepare(figure, copy);
    kit.start();
    figure.build(kit, seconds, place.props);
    kit.finish(isDark);
    studio.draw(pen, kit, {
      width,
      height,
      pixelRatio: view.pixelRatio,
      camera: aim(figure.view, width, height, width / figure.frame[0]),
      isDark,
      seconds,
      sheet: place.props.sheet,
      middle: figure.view.at,
      reach: figure.reach,
    });
    return true;
  };

  /** The graphics card may drop everything it holds. The pictures on the page stay there while a new studio opens. */
  const reopen = async () => {
    if (isReopening) return;
    isReopening = true;
    const again = await openStudio();
    isReopening = false;
    if (!again) return;
    studio = again;
    for (const place of places) {
      place.props = null;
      place.lastPicture = "";
    }
    wake();
  };

  const tick = (now: number) => {
    frame = 0;
    if (document.hidden || studio.isLost()) {
      last = 0;
      if (studio.isLost()) void reopen();
      return;
    }
    const passed = last ? now - last : 0;
    last = now;
    if (passed && !pace(passed)) isTooSlow = true;
    const isStill = reduced.matches || isTooSlow;
    const canMove = !isStill && !isMotionPaused();
    const step = canMove ? Math.min(passed, LONGEST_FRAME_MS) / 1000 : 0;

    // After a rest no time has passed yet, and only the next frame can tell whether something still moves.
    let isBusy = canMove && !passed;
    for (const place of places) {
      if (!place.isOnScreen) continue;
      const { pose } = place.figure;
      if (place.hasStarted) place.seconds = Math.min(place.seconds + step, pose);
      if (draw(place, isStill ? pose : place.seconds)) isBusy = true;
    }
    // While the motion is paused the button stays, or there would be no way to go on.
    const isTelling = places.some(
      ({ isOnScreen, hasStarted, seconds, figure }) => isOnScreen && (isMotionPaused() || (hasStarted && seconds < figure.pose)),
    );
    root.dataset.figures = isTelling && !isStill ? "moving" : "ready";
    if (isBusy) frame = requestAnimationFrame(tick);
    else last = 0;
  };

  const wake = () => {
    if (!frame) frame = requestAnimationFrame(tick);
  };

  const placeOf = (element: Element) => places.find(({ canvas }) => canvas === element);

  const seen = new IntersectionObserver(
    (entries) => {
      for (const { target, intersectionRatio } of entries) {
        const place = placeOf(target);
        if (!place) continue;
        const isOnScreen = intersectionRatio >= ON_SCREEN;
        if (isOnScreen && !place.isOnScreen && isMotionPaused()) place.seconds = place.figure.pose;
        place.isOnScreen = isOnScreen;
        place.hasStarted ||= intersectionRatio >= IN_SIGHT;
      }
      wake();
    },
    { threshold: [ON_SCREEN, IN_SIGHT] },
  );

  const resized = new ResizeObserver((entries) => {
    for (const { target, contentRect } of entries) {
      const place = placeOf(target);
      if (place) Object.assign(place, { width: contentRect.width, height: contentRect.height });
    }
    wake();
  });

  new MutationObserver(wake).observe(root, { attributes: true, attributeFilter: ["class"] });
  onMotionChange(wake);
  document.addEventListener("visibilitychange", wake);
  reduced.addEventListener("change", wake);

  return (canvas: HTMLCanvasElement, name: FigureName, copy: FigureCopy): (() => void) => {
    const pen = canvas.getContext("2d");
    if (!pen) return () => {};
    const figure = catalog[name];
    const place: Place = {
      canvas, pen, figure, copy, width: 0, height: 0, seconds: 0, isOnScreen: false, hasStarted: false, props: null, lastPicture: "",
    };
    places.push(place);
    resized.observe(canvas);
    seen.observe(canvas);

    return () => {
      resized.unobserve(canvas);
      seen.unobserve(canvas);
      places.splice(places.indexOf(place), 1);
      forget(place);
    };
  };
}

let stage: Promise<ReturnType<typeof openStage> | null> | undefined;

/** The names of the weights live in one file, and a sheet printed before it arrives would keep the wrong letters. */
async function prepareStage() {
  const { fontFamily } = getComputedStyle(document.body);
  setTypeface(fontFamily);
  await document.fonts.load(`600 40px ${fontFamily}`).catch(() => []);
  const studio = await openStudio();
  return studio && openStage(studio);
}

/** Draws a figure on a canvas of the page while it is on the screen. Without WebGL2 or a graphics card the page closes its place. */
export async function showFigure(canvas: HTMLCanvasElement, name: FigureName, copy: FigureCopy): Promise<() => void> {
  stage ??= prepareStage();
  const show = await stage;
  if (show) return show(canvas, name, copy);
  // Said for every figure, because another language is another page and <html> loses what the last one wrote on it.
  document.documentElement.dataset.figures = "off";
  return () => {};
}
