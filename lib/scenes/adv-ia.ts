import { clamp, ease, mix, modulo, random } from "./math";
import { back, move, save, solid, turn, zoom, type Shape } from "./placing";
import type { Scene } from "./scene";

const LOOP_SECONDS = 20;
const LINES = 8;
/** Share of the time of a line. The rest is the way back to the margin. */
const WRITING = 0.8;
const LINE_HEIGHT = 11.5;
const SHEET_THICKNESS = 1.6;
const ROUND = 99;

/** Seven different solids, because the seven agents do different work. */
const AGENTS: readonly (Shape & { w: number; h: number; d: number })[] = [
  { w: 22, h: 22, d: 22 },
  { w: 22, h: 25, d: 22, round: ROUND },
  { w: 27, h: 32, d: 27, round: ROUND, taperX: 0, taperZ: 0 },
  { w: 28, h: 28, d: 28, taperX: 0, taperZ: 0 },
  { w: 26, h: 22, d: 24, taperX: 0 },
  { w: 29, h: 20, d: 29, round: ROUND, taperX: 0.5, taperZ: 0.5 },
  { w: 25, h: 17, d: 25, round: 8 },
];

const lineWidth = (seed: number, line: number) => (line ? mix(46, 70, random(seed * 9 + line)) : 34);

function sheet(written: number, seed: number, length = 1) {
  solid(0, 0, 61 * (length - 1), 92, SHEET_THICKNESS, 122 * length, 1.75, { round: 2 });
  for (let line = 0; line < LINES; line++) {
    const width = lineWidth(seed, line) * clamp((written - line) / WRITING);
    if (width > 1) solid(-35 + width / 2, 1.6, -46 + line * LINE_HEIGHT + (line ? 3 : 0), width, 0.7, line ? 3 : 5.5, 1.05);
  }
}

/** Stands on its tip. */
function pen() {
  solid(0, 0, 0, 1.6, 15, 1.6, 2, { round: ROUND, taperX: 6, taperZ: 6 });
  solid(0, 15, 0, 10, 62, 10, 1.7, { round: ROUND, taperX: 1.25, taperZ: 1.25 });
  solid(0, 77, 0, 13.4, 4, 13.4, 1.5, { round: ROUND, accent: 1 });
  solid(0, 81, 0, 13, 58, 13, 1.7, { round: ROUND, taperX: 0.86, taperZ: 0.86 });
}

/** A tall first letter that calms down into a line. */
function signature(t: number) {
  const height = 13 * Math.pow(1 - t, 1.6) + 1.2;
  return { x: -32 + 64 * t + height * 0.55 * Math.sin(t * 30), z: 45 + height * Math.cos(t * 30) * 0.9 };
}

function sign(progress: number) {
  const strokes = 64;
  for (let i = 0; i < strokes * progress; i++) {
    const from = signature(i / strokes);
    const to = signature((i + 1) / strokes);
    save();
    move((from.x + to.x) / 2, 0, (from.z + to.z) / 2);
    turn("y", Math.atan2(from.z - to.z, to.x - from.x));
    solid(0, 0, 0, Math.hypot(to.x - from.x, to.z - from.z) + 0.8, 0.9, 1.9, 1, { accent: 1 });
    back();
  }
}

export const advIa: Scene = {
  tilt: 0.87,
  pose: 5.2,
  build(seconds, { size, width, top, bottom, over, under, window, text, stacked, depth }) {
    const pitch = Math.min(width / 7, 205 * size);
    const small = Math.min(size * 1.12, pitch / 108);
    const large = size * 1.32;
    const now = modulo(seconds / LOOP_SECONDS, 1);
    const lap = Math.floor(seconds / LOOP_SECONDS);

    const row = depth(mix(over, top, 0.5));
    const windowX = (window.left + window.right) / 2;
    const windowZ = depth((window.top + window.bottom) / 2);
    const deskX = mix(text.left, text.right, stacked ? 0.5 : 0.38);
    const deskZ = depth(stacked ? mix(under, bottom, 0.42) : mix(Math.max(text.bottom, text.top + 380 * size), bottom, 0.4));
    const arriveX = stacked ? -100 * size : window.right - 150 * size;
    const arriveZ = stacked ? deskZ : depth(window.bottom - 84 * size);
    const filed = ease((now - 0.6) / 0.15);
    const fileX = deskX + filed * (width - deskX + 120 * size);
    const isFileHere = now < 0.76;

    const paper = (x: number, y: number, z: number, yaw: number, scale: number, written: number, seed: number, length?: number) => {
      save();
      move(x, y, z);
      turn("y", yaw);
      zoom(scale);
      sheet(written, seed, length);
      back();
    };

    AGENTS.forEach(({ w, h, d, ...shape }, i) => {
      const wait = 0.016 * i;
      const seed = i + lap * AGENTS.length;
      const x = width / 2 + (i - 3) * pitch;
      const yaw = (3 - i) * 0.06;

      // Write, hand it in under the window, unroll a new sheet.
      const written = LINES * clamp((now - 0.02 - random(i) * 0.03) / mix(0.5, 0.57, random(i + 7)));
      const handedIn = ease((now - 0.63 - wait) / 0.13);
      const unrolled = ease((now - 0.8 - wait) / 0.09);
      if (handedIn < 1) {
        paper(mix(x, windowX, handedIn), 0, mix(row, windowZ, Math.pow(handedIn, 3)), yaw * (1 - handedIn), small, written, seed);
      }
      if (unrolled > 0) paper(x, 0, row, yaw, small, 0, 0, unrolled);

      // The agent moves with the end of its line, and steps aside when the page is full.
      const line = Math.min(LINES - 1, Math.floor(written));
      const part = written - line;
      const returning = line < LINES - 1 ? ease((part - WRITING) / (1 - WRITING)) : 0;
      const aside = ease((written - LINES + 0.2) / 0.2) * (1 - ease((now - 0.9 - wait * 0.4) / 0.06));
      const isNewSheet = now > 0.9;
      const along = isNewSheet ? 0 : lineWidth(seed, line) * clamp(part / WRITING) * (1 - returning);
      const down = isNewSheet ? 0 : line + returning;
      save();
      move(x, SHEET_THICKNESS * small, row);
      turn("y", yaw);
      zoom(small);
      solid(mix(-20 + along, 62, aside), 36 * aside * (1 - aside), mix(-46 + down * LINE_HEIGHT, 30, aside), w, h, d, 1.95, shape);
      back();

      // The file on the lawyer's side: the last one goes out to the right, the next comes in from under the window.
      const arrived = ease((now - 0.76 - wait) / 0.12);
      const skew = (random(i + 3) - 0.5) * (i < 6 ? 0.22 : 0) - 0.06;
      const height = i * SHEET_THICKNESS * large;
      if (isFileHere) paper(fileX, height, deskZ, skew, large, LINES, i + 3);
      if (arrived > 0) {
        // Down first and then sideways, so none passes behind the text.
        const dropped = 1 - Math.pow(1 - arrived, 5);
        paper(mix(arriveX, deskX, arrived), height, mix(arriveZ, deskZ, dropped), skew * arrived, large, LINES, i + 3);
      }
    });

    // The lawyer decides: one pen, one signature, the only colour on this table.
    const signed = clamp((now - 0.07) / 0.17);
    if (isFileHere) {
      save();
      move(fileX, AGENTS.length * SHEET_THICKNESS * large, deskZ);
      turn("y", -0.06);
      zoom(large);
      sign(signed);
      back();
    }

    const tip = signature(signed);
    const working = ease(now / 0.065) * (1 - ease((now - 0.25) / 0.08));
    save();
    move(
      deskX + large * mix(-66, tip.x, working),
      large * (mix(6.6, 12.5, working) + 60 * working * (1 - working)),
      deskZ + large * mix(96, tip.z, working),
    );
    turn("y", mix(0.05, -0.5, working));
    turn("z", mix(-Math.PI / 2, -0.62, working));
    zoom(large);
    pen();
    back();
  },
};
