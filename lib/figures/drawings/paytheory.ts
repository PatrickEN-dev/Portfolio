import { clamp, mix } from "@/lib/scenes/math";
import type { Figure } from "../figure";
import { frames } from "../frames";
import { ink, palette } from "../palette";
import { plate, tag, word } from "../sheet";
import type { Wire } from "../studio";
import { flip, settle } from "../timing";

/** A package of code crosses the pipeline by itself. The two laps keep the proportion between 1 h and 28 min. */
const STATIONS = [
  { name: "build", x: -152 },
  { name: "tests", x: 0 },
  { name: "deploy", x: 152 },
] as const;
const ROAD_END = 292;
const SLOW_LAP = 4.6;
const FAST_LAP = (SLOW_LAP * 28) / 60;
const SIGN_TURNS_AT = 5.5;
const FAST_FROM = 6.5;
const QUICK_RESTART = FAST_LAP + 0.7;
const BUSY_SECONDS = QUICK_RESTART * 3;
const CALM_RESTART = 7;

function lapAt(seconds: number): number {
  if (seconds < FAST_FROM) return clamp((seconds - 0.5) / SLOW_LAP);
  const since = seconds - FAST_FROM;
  return clamp((since < BUSY_SECONDS ? since % QUICK_RESTART : (since - BUSY_SECONDS) % CALM_RESTART) / FAST_LAP);
}

export const paytheory: Figure<"paytheory", Record<"near" | "far" | "left" | "right", Wire>> = {
  frame: frames.paytheory,
  view: { yaw: 0.44, pitch: 0.4, at: [14, 92, 0] },
  pose: 8.1,
  reach: 420,

  prints: (copy) => ({
    ...Object.fromEntries(
      STATIONS.flatMap(({ name }) => [
        [name, tag(90, 34, copy[name], { size: 0.44 })],
        [`${name}Passed`, tag(90, 34, copy[name], { size: 0.44, isDone: true })],
      ]),
    ),
    before: plate(176, 104, { label: copy.time, value: copy.before, isDark: true, valueSize: 0.5 }),
    after: plate(176, 104, { label: copy.time, value: copy.after, valueSize: 0.46 }),
    code: word(30, 28, "</>", { paper: palette.wood, color: ink.white, size: 13, weight: 700 }),
  }),

  wires: (make) => ({
    near: make([[-280, 8, 13], [280, 8, 13]], 1.7),
    far: make([[-280, 8, -13], [280, 8, -13]], 1.7),
    left: make([[-62, 0, -64], [-62, 130, -64]], 2.6),
    right: make([[62, 0, -88], [62, 130, -88]], 2.6),
  }),

  build(kit, seconds, { spots, wires }) {
    const lap = lapAt(seconds);
    const x = mix(-ROAD_END, ROAD_END, lap);
    const size = clamp(lap * 16) * clamp((1 - lap) * 16);

    kit.lay(0, 0, 0, 590, 56, 6, { radius: 28, bevel: 2, color: palette.sand });
    kit.hang(wires.near, { energy: 0.7 });
    kit.hang(wires.far, { energy: 0.7 });

    STATIONS.forEach((station, i) => {
      const isInside = Math.abs(x - station.x) < 48 && size > 0.5;
      const hasPassed = seconds >= FAST_FROM || x > station.x + 50;
      const risen = settle(seconds, i * 0.12, 0.7 + i * 0.12);
      const height = 78 * risen * (isInside ? 1 + 0.018 * Math.sin(seconds * 34) : 1);
      kit.lay(station.x, 0, 0, 98, 96, height, { radius: 11, bevel: 4 });
      kit.lay(station.x, height, 0, 76, 74, 3, { radius: 11, metal: 0.3 });
      kit.stand(station.x, 24 * risen, 47.13, 90, 34, 1.8, {
        radius: 4,
        bevel: 0,
        face: spots[hasPassed ? `${station.name}Passed` : station.name],
        fade: 1 - clamp(risen * 2 - 1),
      });
      for (const side of [-1, 1]) {
        const door = { yaw: Math.PI / 2, radius: 12, bevel: 0.6, color: palette.coal };
        kit.stand(station.x + side * 48.6, 7, 0, 46, 42 * clamp(risen), 2, door);
      }
      if (isInside) kit.glow([station.x + 56, 30, 0], 74, 0.5);
    });

    if (size > 0.02) {
      const cube = { at: [x, 8, 0], scale: size } as const;
      kit.lay(0, 0, 0, 32, 32, 30, { radius: 7, bevel: 3, color: palette.wood }, cube);
      kit.stand(0, 1, 15.8, 29, 27, 1, { radius: 6, bevel: 0.4, face: spots.code }, cube);
      kit.glow([x, 20, 0], 70, 0.28 * size);
    }

    kit.hang(wires.left);
    kit.hang(wires.right);
    const sign = flip(seconds, SIGN_TURNS_AT, SIGN_TURNS_AT + 0.8);
    kit.stand(0, 124, -66, 176, 104, 12, {
      yaw: 0.2 + Math.sin(seconds * 1.1) * 0.02 + sign.angle,
      radius: 17,
      bevel: 3,
      isHigh: true,
      face: spots[sign.isTurned ? "after" : "before"],
    });
  },
};
