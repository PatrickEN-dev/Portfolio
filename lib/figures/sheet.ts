import { css, ink, palette, type Rgb } from "./palette";

type Pen = CanvasRenderingContext2D;

/** What the front of a piece shows, in the units of the piece. */
export type Print = { width: number; height: number; paper: Rgb; draw?: (pen: Pen) => void };

/** Where a print is on the sheet, from 0 to 1, and the colour that its piece takes around it. */
export type Spot = { box: readonly [left: number, top: number, right: number, bottom: number]; paper: Rgb };

type Lettering = {
  weight?: number;
  align?: CanvasTextAlign;
  /** In ems. */
  tracking?: number;
  /** The text shrinks until it fits, because the same words are longer in another language. */
  max?: number;
};

const SHEET_WIDTH = 2048;
const PIXELS_PER_UNIT = 3;
/** Around each print goes some more of its paper, or a thread of nothing shows at the edge of the piece. */
const MARGIN = 4;
const SMALLEST_TEXT = 6;

let typeface = "sans-serif";

export function setTypeface(family: string) {
  typeface = family;
}

export function write(
  pen: Pen,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  { weight = 600, align = "left", tracking = -0.02, max = Infinity }: Lettering = {},
) {
  const setSize = (pixels: number) => {
    pen.letterSpacing = `${(pixels * tracking).toFixed(2)}px`;
    pen.font = `${weight} ${pixels}px ${typeface}`;
  };
  setSize(size);
  for (let smaller = size - 0.5; pen.measureText(text).width > max && smaller >= SMALLEST_TEXT; smaller -= 0.5) setSize(smaller);
  pen.fillStyle = color;
  pen.textAlign = align;
  pen.textBaseline = "alphabetic";
  pen.fillText(text, x, y);
}

function trace(pen: Pen, color: string, width: number, points: readonly (readonly [number, number])[]) {
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.lineCap = pen.lineJoin = "round";
  pen.beginPath();
  for (const [x, y] of points) pen.lineTo(x, y);
  pen.stroke();
}

export function dot(pen: Pen, x: number, y: number, radius: number, color: string) {
  pen.fillStyle = color;
  pen.beginPath();
  pen.arc(x, y, radius, 0, Math.PI * 2);
  pen.fill();
}

export function check(pen: Pen, x: number, y: number, size: number, color: string) {
  trace(pen, color, size * 0.26, [[x - size * 0.44, y + size * 0.04], [x - size * 0.12, y + size * 0.38], [x + size * 0.48, y - size * 0.34]]);
}

/** A green tick for what is done, a warning for what is not. */
export function mark(pen: Pen, x: number, y: number, radius: number, isDone: boolean) {
  dot(pen, x, y, radius, css(isDone ? palette.green : palette.alert));
  if (isDone) {
    check(pen, x, y, radius, "#fff");
    return;
  }
  trace(pen, ink.black, radius * 0.26, [[x, y - radius * 0.5], [x, y + radius * 0.1]]);
  dot(pen, x, y + radius * 0.5, radius * 0.15, ink.black);
}

export const seal: Print = { width: 24, height: 24, paper: palette.green, draw: (pen) => check(pen, 12, 12, 12, "#fff") };

export const warning: Print = { width: 24, height: 24, paper: palette.alert, draw: (pen) => mark(pen, 12, 12, 12, false) };

/** One word in the middle. */
export const word = (
  width: number,
  height: number,
  text: string,
  { paper = palette.cream, color = ink.black, size = 14, weight = 650 }: { paper?: Rgb; color?: string; size?: number; weight?: number } = {},
): Print => ({
  width,
  height,
  paper,
  draw: (pen) => write(pen, text, width / 2, height / 2 + size * 0.35, size, color, { align: "center", weight, max: width * 0.9 }),
});

/** One line, with a tick beside it when something is done. */
export function tag(width: number, height: number, text: string, { size = 0.45, isDark = false, isDone = false } = {}): Print {
  const pixels = height * size;
  return {
    width,
    height,
    paper: isDark ? palette.coal : palette.cream,
    draw(pen) {
      write(pen, text, isDone ? width * 0.09 : width / 2, height * 0.5 + pixels * 0.35, pixels, isDark ? ink.amber : ink.black, {
        align: isDone ? "left" : "center",
        max: isDone ? width * 0.91 - height * 0.85 : width * 0.88,
      });
      if (isDone) mark(pen, width - height * 0.5, height * 0.5, height * 0.24, true);
    },
  };
}

type Plate = { label: string; value: string; isDark?: boolean; isDone?: boolean; labelSize?: number; valueSize?: number };

/** A label above and a value below. */
export function plate(
  width: number,
  height: number,
  { label, value, isDark = false, isDone = false, labelSize = 0.155, valueSize = 0.44 }: Plate,
): Print {
  const pad = width * 0.085;
  return {
    width,
    height,
    paper: isDark ? palette.coal : palette.cream,
    draw(pen) {
      write(pen, label, pad, height * 0.3, height * labelSize, isDark ? ink.tan : ink.brown, {
        weight: 550,
        tracking: -0.01,
        max: width - pad * 1.7,
      });
      write(pen, value, pad - 1, height * 0.8, height * valueSize, isDark ? ink.amber : ink.black, {
        weight: 650,
        tracking: -0.045,
        max: width - pad * 2 - (isDone ? height * 0.3 : 0),
      });
      if (isDone) mark(pen, width - pad - height * 0.1, height * 0.67, height * 0.105, true);
    },
  };
}

/** All the prints of a figure on one canvas, no bigger than they need. */
export function printSheet(prints: Record<string, Print>): { canvas: HTMLCanvasElement; spots: Record<string, Spot> } {
  let left = MARGIN;
  let top = MARGIN;
  let rowHeight = 0;
  let width = 4;
  const places = Object.entries(prints).map(([name, print]) => {
    const wide = Math.ceil(print.width * PIXELS_PER_UNIT);
    const tall = Math.ceil(print.height * PIXELS_PER_UNIT);
    if (left > MARGIN && left + wide + MARGIN > SHEET_WIDTH) {
      left = MARGIN;
      top += rowHeight + MARGIN * 2;
      rowHeight = 0;
    }
    const place = { name, print, left, top, wide, tall };
    left += wide + MARGIN * 2;
    rowHeight = Math.max(rowHeight, tall);
    width = Math.max(width, left);
    return place;
  });

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = top + rowHeight + MARGIN;
  const pen = canvas.getContext("2d");
  const spots: Record<string, Spot> = {};
  for (const { name, print, left: x, top: y, wide, tall } of places) {
    const box = [x / canvas.width, y / canvas.height, (x + wide) / canvas.width, (y + tall) / canvas.height] as const;
    spots[name] = { box, paper: print.paper };
    if (!pen) continue;
    pen.fillStyle = css(print.paper);
    pen.fillRect(x - MARGIN, y - MARGIN, wide + MARGIN * 2, tall + MARGIN * 2);
    pen.save();
    pen.translate(x, y);
    pen.scale(wide / print.width, tall / print.height);
    print.draw?.(pen);
    pen.restore();
  }
  return { canvas, spots };
}
