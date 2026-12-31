import { clamp, ease, mix, modulo } from "./math";
import { back, move, save, solid, turn, zoom } from "./placing";
import type { Place, Scene } from "./scene";

const LOOP_SECONDS = 24;
const STONES = 13;
const KEYSTONE = (STONES - 1) / 2;
const RADIUS = 108;
const STONE_HEIGHT = 38;
const PITCH = 350;
const PIER = 26;
/** How far the bubbles lie back, into the light of the lamp. */
const LEAN = 0.95;

type Message = { x: number; mine: boolean; width: number; lines: number };

const CONVERSATION: readonly Message[] = [
  { x: 0.09, mine: false, width: 150, lines: 2 },
  { x: 0.25, mine: true, width: 110, lines: 2 },
  { x: 0.41, mine: false, width: 176, lines: 3 },
  { x: 0.57, mine: true, width: 128, lines: 2 },
  { x: 0.73, mine: false, width: 150, lines: 2 },
  { x: 0.89, mine: true, width: 84, lines: 2 },
];

const SHORT_CONVERSATION: readonly Message[] = [
  { x: 0.19, mine: false, width: 150, lines: 2 },
  { x: 0.45, mine: true, width: 110, lines: 2 },
  { x: 0.68, mine: false, width: 128, lines: 2 },
  { x: 0.89, mine: true, width: 84, lines: 2 },
];

/** placed(i) goes from 0, not there yet, to 1, in its place. */
function arch(accent: number, placed: (stone: number) => number) {
  const step = Math.PI / STONES;
  for (let i = 0; i < STONES; i++) {
    const progress = placed(i);
    if (progress <= 0) continue;
    const grown = ease(progress * 3);
    save();
    move(0, 120 * Math.pow(1 - progress, 3), 0);
    turn("z", step * (i + 0.5) - Math.PI / 2);
    solid(0, RADIUS, 0, (2 * RADIUS * Math.tan(step / 2) - 0.8) * grown, STONE_HEIGHT * grown, 58 * grown, i % 2 ? 1.6 : 1.72, {
      taperX: (RADIUS + STONE_HEIGHT) / RADIUS,
      accent: i === KEYSTONE ? accent : 0,
    });
    back();
  }
}

function beam(x0: number, y0: number, x1: number, y1: number, z: number, thickness: number, tone: number) {
  save();
  move(x0, y0, z);
  turn("z", Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2);
  solid(0, 0, 0, thickness, Math.hypot(x1 - x0, y1 - y0), thickness, tone);
  back();
}

/** The cimbre: the wooden frame that carries the stones until the last one is in. */
function woodenFrame() {
  const r = RADIUS - 5;
  for (const side of [-20, 20]) {
    for (let i = 0; i < 9; i++) {
      const a = (Math.PI * i) / 9;
      const b = (Math.PI * (i + 1)) / 9;
      beam(r * Math.cos(a), r * Math.sin(a), r * Math.cos(b), r * Math.sin(b), side, 8, 2.3);
    }
    beam(-r, 2, r, 2, side, 8, 2.3);
    beam(0, 2, 0, r, side, 7, 2.1);
    beam(0, 4, r * 0.7, r * 0.7, side, 6, 2.1);
    beam(0, 4, -r * 0.7, r * 0.7, side, 6, 2.1);
  }
}

function buildArches(now: number, { size, window, over, depth }: Place) {
  const x = (window.left + window.right) / 2;
  const moved = ease((now - 19.5) / 3.6);
  const lowered = ease((now - 17.4) / 2) * (1 - ease((now - 22.3) / 1.6)) * 142;
  const falls = (stone: number) => {
    const order = stone === KEYSTONE ? STONES - 1 : stone < KEYSTONE ? 2 * stone : 2 * (STONES - 1 - stone) + 1;
    return clamp((now - 0.8 - order * 1.2) / 1.2);
  };

  save();
  move(x, 0, depth(over - 36 * size));
  zoom(size);
  // Finished arches as far as the left edge. The next pier comes out of the table while the row makes room.
  for (let i = -Math.ceil(x / size / PITCH) - 1; i < 2; i++) {
    const at = (i - moved) * PITCH;
    const risen = i > 0 ? moved : 1;
    if (risen < 0.02) continue;
    solid(at + PITCH / 2, 0, 0, PITCH - 2 * RADIUS - 6, PIER * risen, 70, 1.45);
    if (i > 0) continue;
    save();
    move(at, PIER, 0);
    if (i < 0) arch(0.36, () => 1);
    else arch(mix(0.62, 0.36, moved), falls);
    back();
  }
  move(0, PIER - lowered, 0);
  woodenFrame();
  back();
}

function checkMark(progress: number) {
  const stroke = (x: number, z: number, yaw: number, length: number) => {
    save();
    move(x, 12, z);
    turn("y", yaw);
    solid(length / 2, 0, 0, length, 2.5, 5.5, 8, { round: 1 });
    back();
  };
  stroke(-11, 1, -0.78, 14 * clamp(progress * 3));
  stroke(-1.5, 10.5, 0.9, 27 * clamp(progress * 1.5 - 0.5));
}

/** The last word is the customer's, and it has the colour of the keystone. */
function talk(now: number, { size, width, under, bottom, stacked, depth }: Place) {
  const messages = stacked ? SHORT_CONVERSATION : CONVERSATION;
  messages.forEach((message, i) => {
    const isLast = i === messages.length - 1;
    const age = now - 1.4 - (i * 13.6) / (messages.length - 1);
    const shown = ease(age / 0.7) * (1 - ease((now - 19.6 - i * 0.12) / 0.9));
    if (shown <= 0) return;

    const { mine, lines } = message;
    const height = lines > 2 ? 78 : 60;
    const accent = isLast ? 0.6 : 0;
    save();
    move(width * message.x, 0, depth(mix(under, bottom, mine ? 0.8 : 0.62)));
    zoom(size * shown);
    turn("y", mine ? 0.16 : -0.16);

    save();
    move(0, height / 2 + 20, 0);
    turn("x", Math.PI / 2 - LEAN);
    solid(0, 0, 0, message.width, 12, height, 1.6, { round: 24, accent });
    if (isLast) checkMark(clamp((age - 0.5) / 0.4));
    else if (age < 1.4) {
      for (const dot of [-1, 0, 1]) solid(dot * 19, 12, 3 * Math.sin(age * 5 - dot), 10, 3, 10, 2.1, { round: 99 });
    } else {
      for (let line = 0; line < lines; line++) {
        const length = message.width - 62 - line * 18;
        solid(24 - message.width / 2 + length / 2, 12, (line - (lines - 1) / 2) * 16, length, 1.4, 5.5, 2.2, { round: 3 });
      }
    }
    back();

    const side = mine ? 1 : -1;
    move(side * (message.width / 2 - 32), height / 2 + 20, 0);
    turn("x", -LEAN);
    move(0, 8 - height / 2, 6);
    turn("z", Math.PI + side * 0.45);
    solid(0, 0, 0, 30, 28, 12, 1.6, { taperX: 0, accent });
    back();
  });
}

export const cimbre: Scene = {
  tilt: 0.47,
  pose: 13.2,
  build(seconds, place) {
    const now = modulo(seconds, LOOP_SECONDS);
    const closer = { ...place, size: place.size * 0.95 };
    buildArches(now, closer);
    talk(now, closer);
  },
};
