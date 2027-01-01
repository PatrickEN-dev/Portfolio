import { clamp, mix } from "@/lib/scenes/math";
import type { Figure } from "../figure";
import { frames } from "../frames";
import { curve } from "../meshes";
import { ink, palette, type Rgb } from "../palette";
import { check, write, type Print } from "../sheet";
import type { Wire } from "../studio";
import { flip, glide, settle } from "../timing";
import { turned, type Vector } from "../vectors";

/** "Keeping it running in production is another stage." A failure shows on the line, gets noticed, and the system recovers. */
const LEAN = 0.12;
const PULSE = [
  [-88, 0], [-72, 4], [-58, -3], [-42, 4], [-26, 0], [-12, 5], [2, 35], [13, -12], [24, 20], [36, 0], [52, 4], [68, -2], [88, 1],
] as const;
const LINE_COLOR: Rgb = [0.93, 0.52, 0.25];
/** How fast the line is drawn, in points: slowly at first, a burst at the failure, and then back to normal. */
const PACE = [
  { from: 0.6, lasts: 0.35, points: 2 },
  { from: 0.95, lasts: 0.75, points: 3 },
  { from: 1.7, lasts: 0.7, points: 4 },
  { from: 2.4, lasts: 1.3, points: 3 },
] as const;
const BADGE = { width: 116, height: 25 };

const onScreen = (x: number, y: number, out: number): Vector => [
  x * Math.cos(LEAN) + out * Math.sin(LEAN),
  46 + y,
  out * Math.cos(LEAN) - x * Math.sin(LEAN),
];

const status = (text: string, paper: Rgb, color: string, isDone = false): Print => ({
  ...BADGE,
  paper,
  draw(pen) {
    write(pen, text, isDone ? 12 : BADGE.width / 2, BADGE.height / 2 + 5, 14, color, {
      align: isDone ? "left" : "center",
      weight: 650,
      max: isDone ? 82 : 100,
    });
    if (isDone) check(pen, BADGE.width - 14, BADGE.height / 2, 11, color);
  },
});

export const production: Figure<"production", { line: Wire }> = {
  frame: frames.production,
  view: { yaw: 0.34, pitch: 0.24, at: [0, 63, 0] },
  pose: 4.3,
  reach: 200,
  playsOnce: true,
  waitsAt: 0.95,

  prints: (copy) => ({
    screen: {
      width: 214,
      height: 112,
      paper: palette.coal,
      draw(pen) {
        pen.strokeStyle = "rgb(244 199 157 / .13)";
        pen.lineWidth = 1;
        for (let y = 44; y < 104; y += 18) pen.strokeRect(14, y, 186, 0);
        write(pen, copy.screen, 15, 25, 15.5, ink.ivory, { max: 67 });
      },
    },
    live: status(copy.live, palette.green, "#fff"),
    failure: status(copy.failure, palette.alert, ink.black),
    recovered: status(copy.recovered, palette.green, "#fff", true),
  }),

  wires: (make) => ({ line: make(curve(PULSE.map(([x, y]) => onScreen(x, y, 8.5)), 14), 2.5) }),

  build(kit, seconds, { spots, wires }) {
    const risen = settle(seconds, 0, 0.7);
    const monitor = { at: [0, 0, 0], turn: turned("y", LEAN), scale: risen } as const;
    kit.lay(0, 0, 0, 96, 50, 6, { radius: 16, bevel: 2, color: palette.stone }, monitor);
    kit.stand(0, 4, -4, 30, 18, 9, { radius: 3, bevel: 1.4, color: palette.stone }, monitor);
    kit.stand(0, 16, 0, 214, 112, 11, { radius: 13, bevel: 3, face: spots.screen }, monitor);

    const drawn = PACE.reduce((sum, { from, lasts, points }) => sum + clamp((seconds - from) / lasts) * points, 0);
    const last = PULSE.length - 1;
    if (risen > 0.95) {
      kit.hang(wires.line, { to: drawn / last, color: LINE_COLOR, roughness: 0.34, hasShadow: false });
      const [x0, y0] = PULSE[Math.floor(drawn)] ?? PULSE[last]!;
      const [x1, y1] = PULSE[Math.floor(drawn) + 1] ?? [x0, y0];
      const tip = onScreen(mix(x0, x1, drawn % 1), mix(y0, y1, drawn % 1), 9);
      if (drawn > 0 && drawn < last) {
        kit.ball(...tip, 4.4, { glow: 1.1 });
        kit.glow(tip, 58, 0.8);
      }
    }

    const failed = flip(seconds, 1.75, 2.1);
    const recovered = flip(seconds, 2.75, 3.25);
    const isFailing = failed.isTurned && !recovered.isTurned;
    kit.stand(40, 94, 8, BADGE.width, BADGE.height, 6, {
      radius: 12.4,
      bevel: 1.8,
      tip: failed.isTurned ? recovered.angle : failed.angle,
      face: spots[recovered.isTurned ? "recovered" : isFailing ? "failure" : "live"],
    }, monitor);
    const alarm = glide(seconds, 1.8, 2) * (1 - glide(seconds, 2.8, 3.1));
    kit.glow(onScreen(46, 60, 20), 150, 0.2 * alarm * (0.75 + 0.25 * Math.sin(seconds * 10)));
  },
};
