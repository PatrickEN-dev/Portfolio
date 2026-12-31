import { clamp, ease, mix, modulo, random } from "./math";
import { back, move, save, solid, turn, zoom, type Shape } from "./placing";
import type { Scene } from "./scene";

const TILT = 0.87;
const SINE = Math.sin(TILT);
const COSINE = Math.cos(TILT);
const LOOP_SECONDS = 20;
const LINES = 8;
/** Share of the time of a line. The rest is the way back to the margin. */
const WRITING = 0.8;
const LINE_HEIGHT = 11.5;
const SHEET_THICKNESS = 1.6;
const ROUND = 99;

/** The seconds of the loop in which the gavel meets the document. */
const STRIKES = [6.1, 6.95, 7.8, 10.1, 10.95] as const;
const FALL_SECONDS = 0.17;
const HIGHEST = 0.62;
const HEAD = { height: 58, radius: 19 };
/** From the middle of the head to the hand. */
const HANDLE = 142;
const WOOD = { tone: 0.5, accent: 0.4 };
const BAND = { tone: 1.9, accent: 0 };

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

/** Its head stands around the origin and its handle points along x. */
function gavel() {
  const { height, radius } = HEAD;
  const drum = (y: number, h: number, r: number, { tone, accent } = WOOD) =>
    solid(0, y, 0, r * 2, h, r * 2, tone, { round: ROUND, accent });
  drum(-height / 2, 13, radius);
  drum(13 - height / 2, 4, radius - 1, BAND);
  drum(17 - height / 2, height - 34, radius - 3.5);
  drum(height / 2 - 17, 4, radius - 1, BAND);
  drum(height / 2 - 13, 13, radius);
  save();
  turn("z", -Math.PI / 2);
  solid(0, 12, 0, 7.5, HANDLE - 8, 7.5, WOOD.tone, { round: ROUND, taperX: 1.7, taperZ: 1.7, accent: WOOD.accent });
  solid(0, HANDLE + 4, 0, 13, 5, 13, BAND.tone, { round: ROUND, accent: BAND.accent });
  back();
}

/** How far the hand lifts the gavel: up in calm, down at once, and a small jump after the last strike. */
function raisedAt(t: number) {
  const next = STRIKES.find((strike) => t < strike);
  const last = STRIKES.findLast((strike) => t >= strike);
  const lifted = last === undefined ? 1 : 1 - Math.pow(1 - clamp((t - last) / 0.4), 2);
  if (next === undefined) return 0.3 * lifted;
  return lifted * (1 - Math.pow(clamp((t - next) / FALL_SECONDS + 1), 2));
}

/** What lies on the table jumps a little with every strike. */
function jumpAt(t: number) {
  const last = STRIKES.findLast((strike) => t >= strike);
  if (last === undefined) return 0;
  const passed = clamp((t - last) / 0.3);
  return 4 * passed * (1 - passed);
}

export const advIa: Scene = {
  tilt: TILT,
  pose: 5.4,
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
    const deskY = stacked ? mix(under, bottom, 0.42) : mix(Math.max(text.bottom, text.top + 380 * size), bottom, 0.4);
    const deskZ = depth(deskY);
    const arriveX = stacked ? -100 * size : window.right - 150 * size;
    const arriveZ = stacked ? deskZ : depth(window.bottom - 84 * size);
    const filed = ease((now - 0.6) / 0.15);
    const fileX = deskX + filed * (width - deskX + 120 * size);
    const isFileHere = now < 0.76;
    const clock = now * LOOP_SECONDS;
    const jump = jumpAt(clock);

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
      if (isFileHere) paper(fileX, height + jump * i * 1.5 * large, deskZ, skew, large, LINES, i + 3);
      if (arrived > 0) {
        // Down first and then sideways, so none passes behind the text.
        const dropped = 1 - Math.pow(1 - arrived, 5);
        paper(mix(arriveX, deskX, arrived), height, mix(arriveZ, deskZ, dropped), skew * arrived, large, LINES, i + 3);
      }
    });

    // The lawyer decides: one pen, one signature, the only colour on this table.
    const signed = clamp((now - 0.05) / 0.13);
    if (isFileHere) {
      save();
      move(fileX, (AGENTS.length * SHEET_THICKNESS + jump * (AGENTS.length - 1) * 1.5) * large, deskZ);
      turn("y", -0.06);
      zoom(large);
      sign(signed);
      back();
    }

    const tip = signature(signed);
    const working = ease(now / 0.045) * (1 - ease((now - 0.185) / 0.065));
    save();
    move(
      deskX + large * mix(-66, tip.x, working),
      large * (mix(6.6, 12.5, working) + 60 * working * (1 - working) + 5 * jump),
      deskZ + large * mix(96, tip.z, working),
    );
    turn("y", mix(0.05, -0.5, working));
    turn("z", mix(-Math.PI / 2, -0.62, working));
    zoom(large);
    pen();
    back();

    // Then the gavel falls on what was signed, and goes back to its place beside the pen.
    const judging = ease((clock - 4.3) / 0.9) * (1 - ease((clock - 11.35) / 0.95));
    const paperTop = AGENTS.length * SHEET_THICKNESS;
    const yaw = mix(0.12, -0.3, judging);
    const headX = mix(118, 4, judging);
    const strikeZ = stacked ? 4 : -14;
    const headZ = mix(94, strikeZ, judging);
    // The head stays below the text, however little room there is.
    const free = (deskY - text.bottom) / large + strikeZ * SINE - (paperTop + HEAD.height + 24) * COSINE;
    const raised = Math.asin(clamp(free / (HANDLE * COSINE), 0.2, Math.sin(HIGHEST)));
    save();
    move(
      deskX + large * (headX + HANDLE * Math.cos(yaw)),
      large * (mix(6, paperTop + HEAD.height / 2, judging) + 70 * judging * (1 - judging)),
      deskZ + large * (headZ - HANDLE * Math.sin(yaw)),
    );
    turn("y", yaw);
    turn("z", -mix(0.09, raised * raisedAt(clock), judging));
    turn("x", (Math.PI / 2) * (1 - judging));
    zoom(large);
    move(-HANDLE, 0, 0);
    gavel();
    back();
  },
};
