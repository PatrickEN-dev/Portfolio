import { clamp, ease, mix, modulo, random } from "./math";
import { back, move, save, solid, turn, zoom } from "./placing";
import type { Place, Scene } from "./scene";

const LANES = 9;
const FLIGHT_SECONDS = 5.2;
const LETTERS_IN_THE_AIR = 3;

/** One unit wide. The flap is only a fold: light and shade draw the V. */
function envelope(tone: number) {
  solid(0, 0, 0, 1, 0.05, 0.68, tone, { round: 0.04 });
  save();
  move(0, 0.06, -0.33);
  turn("x", Math.PI / 2 - 0.16);
  solid(0, 0, 0, 0.98, 0.42, 0.025, tone * 1.14, { taperX: 0.02 });
  back();
}

/** Rows of envelopes leave from one point behind the window, each row in its own lane. */
function sendMail(seconds: number, { size, width, top, bottom, window, text, depth }: Place) {
  const fromX = (window.left + window.right) / 2;
  const fromY = (window.top + window.bottom) / 2;
  const step = 124 * size;
  const far = Math.hypot(width, bottom);
  for (let lane = 0; lane < LANES; lane++) {
    const angle = mix(0.55, Math.PI - 0.55, lane / (LANES - 1));
    for (let r = 140 * size + modulo(seconds * 26 * size + (lane % 2) * step * 0.5, step); r < far; r += step) {
      const x = fromX + r * Math.cos(angle);
      const y = fromY - r * Math.sin(angle);
      if (x < -60 || x > width + 60) continue;
      const rise = ease((r - 100 * size) / (260 * size));
      const lift = 64 * size * rise;
      // They land, and become paper again, before the text and before the project above.
      const toText = Math.hypot(
        Math.max(text.left - x, x - text.right, 0),
        Math.max(text.top - y + lift * 0.75, y - lift * 0.75 - text.bottom, 0),
      );
      const flying = Math.min(ease((y - top + 40 * size) / (90 * size)), ease(toText / (46 * size) - 1));
      if (flying <= 0) continue;
      save();
      move(x, flying * (lift + 4 * size * Math.sin(seconds * 0.9 + lane * 2 + r * 0.01)), depth(y));
      turn("y", (Math.PI / 2 - angle) * -0.35);
      turn("x", 0.5 * flying * rise);
      zoom(66 * size * mix(0.6, 1, flying));
      envelope(mix(1.001, 1.64, flying));
      back();
    }
  }
}

/**
 * Every letter that lands makes its pile one letter taller, so the row of piles is a chart. The row walks slowly to the
 * right and the piles grow on the way, which is why it never has to start again.
 */
function growChart(seconds: number, { size, width, under, bottom, window, stacked, depth }: Place) {
  const pitch = 74 * size;
  const wide = 54 * size;
  const thick = 6.2 * size;
  const speed = 6.5 * size;
  const piles = Math.ceil(width / pitch) + 2;
  const base = depth(mix(under, bottom, 0.74));
  // They come out under the window and drop before they go sideways, so none passes behind the text.
  const fromX = stacked ? -80 * size : (window.left + window.right) / 2;
  const fromZ = stacked ? base - 40 * size : depth(window.bottom - 40 * size);
  const trend: { x: number; y: number }[] = [];

  for (let line = 0; line < 4; line++) {
    solid(width / 2, 0, base - 30 * size - line * 58 * size, width + 60, 1.2, 1.6 * size, line ? 1.22 : 1.5);
  }

  for (let i = 0; i < piles; i++) {
    const walked = i * pitch + seconds * speed;
    const lap = Math.floor(walked / (piles * pitch));
    const x = modulo(walked, piles * pitch) - pitch;
    const id = i + lap * piles;
    const gain = mix(0.72, 1.2, random(id));
    const lettersAt = (px: number) => (1.4 + 21 * Math.pow(clamp(px / width), 1.45)) * gain;
    const letters = Math.floor(lettersAt(x));
    const yaw = -0.3 + (random(id + 5) - 0.5) * 0.1;

    for (let j = 0; j < letters; j++) {
      save();
      move(x + (random(id * 31 + j) - 0.5) * 3 * size, j * thick, base + (random(id * 17 + j) - 0.5) * 3 * size);
      turn("y", yaw + (random(id * 13 + j) - 0.5) * 0.09);
      solid(0, 0, 0, wide, thick * 0.94, wide * 0.68, 1.5 + 0.2 * (j % 2), { round: 2 * size });
      back();
    }
    if (letters) {
      save();
      move(x, letters * thick - 0.05 * wide, base);
      turn("y", yaw);
      zoom(wide);
      envelope(1.6);
      back();
    }
    trend.push({ x, y: lettersAt(x) * thick + 30 * size });

    for (let m = 1; m <= LETTERS_IN_THE_AIR; m++) {
      const landsAt = Math.pow(((letters + m) / gain - 1.4) / 21, 1 / 1.45) * width;
      const progress = 1 - (landsAt - x) / speed / FLIGHT_SECONDS;
      if (progress <= 0) break;
      const t = ease(progress);
      const arc = (stacked ? 20 : mix(40, 72, x / width)) * 2 * Math.sin(Math.PI * t) * (1 - t);
      // Behind the row until the pile is reached, then in from the back, under the rod.
      const behind = (stacked ? 40 : 80) * (1 - ease((t - 0.72) / 0.28));
      save();
      move(
        mix(fromX, x, t),
        mix((stacked ? 10 : 40) * size, (letters + m - 1) * thick, t) + arc * size,
        mix(fromZ, base - behind * size, 1 - Math.pow(1 - t, 3)),
      );
      turn("y", yaw * t);
      turn("x", 0.5 * (1 - t));
      zoom(mix(66 * size, wide, t));
      envelope(1.7);
      back();
    }
  }

  trend.sort((a, b) => a.x - b.x);
  trend.forEach(({ x, y }, i) => {
    solid(x, y - 2.6 * size, base, 8.5 * size, 5.2 * size, 8.5 * size, -1.2, { round: 99, accent: 0.8 });
    const next = trend[i + 1];
    if (!next) return;
    save();
    move(x, y, base);
    turn("z", Math.atan2(next.y - y, next.x - x) - Math.PI / 2);
    solid(0, 0, 0, 2.6 * size, Math.hypot(next.x - x, next.y - y), 2.6 * size, -1.2, { accent: 0.8 });
    back();
  });
}

export const coldmail: Scene = {
  tilt: 0.73,
  pose: 3,
  build(seconds, place) {
    sendMail(seconds, place);
    growChart(seconds, place);
  },
};
