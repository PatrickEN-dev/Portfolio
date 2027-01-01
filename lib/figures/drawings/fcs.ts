import { clamp, mix } from "@/lib/scenes/math";
import type { Figure } from "../figure";
import { frames } from "../frames";
import { palette, type Rgb } from "../palette";
import { plate } from "../sheet";
import type { Wire } from "../studio";
import { flip, glide, settle } from "../timing";

/** A cash-flow dashboard. With the N+1, each pair of bars waits for its own query. Fixed, a single one raises them all. */
const INCOME = [56, 72, 66, 90, 106, 128];
const EXPENSES = [40, 48, 56, 52, 62, 58];
const BASE = 11;
const RAIL = { from: -170, z: 48 };
const barX = (i: number) => -100 + i * 54;
const RAIL_END = barX(INCOME.length - 1);

const SLOW_FROM = 0.9;
const SLOW_EVERY = 0.42;
const slowTrip = (i: number) => 0.16 + 0.045 * i;
const CLEARS_AT = 3.95;
const SINGLE_AT = 5.05;
const SINGLE_TRIP = 0.34;
const REPEATS_FROM = 9;
const REPEATS_EVERY = 6;

export const fcs: Figure<"fcs", Record<"left" | "right", Wire>> = {
  frame: frames.fcs,
  view: { yaw: 0.44, pitch: 0.38, at: [0, 104, 0] },
  pose: 6.8,
  reach: 420,

  prints: (copy) => {
    const sizes = { valueSize: 0.31, labelSize: 0.165 };
    return {
      slow: plate(200, 100, { ...sizes, label: copy.slow, value: copy.slowValue, isDark: true }),
      fast: plate(200, 100, { ...sizes, label: copy.fast, value: copy.fastValue }),
    };
  },

  wires: (make) => ({
    left: make([[-144, BASE, -66], [-144, 128, -66]], 2.5),
    right: make([[-24, BASE, -92], [-24, 128, -92]], 2.5),
  }),

  build(kit, seconds, { spots, wires }) {
    const fade = 1 - clamp(settle(seconds, 0.05, 0.8) * 2);
    kit.lay(0, 0, 0, 452, 142, BASE, { radius: 30, bevel: 2.8, color: palette.sand, fade });
    const rail = { radius: 5, bevel: 0.6, color: palette.stone, fade };
    kit.lay((RAIL.from + RAIL_END) / 2 + 6, BASE - 0.4, RAIL.z, RAIL_END - RAIL.from + 22, 10, 2, rail);
    for (let i = 0; i < 3; i++) {
      const fallen = settle(seconds, 0.15 + i * 0.12, 0.8 + i * 0.12);
      if (fallen <= 0) continue;
      const disk = { bevel: 2.8, color: palette.coal, fade: 1 - clamp(fallen * 2.2) };
      kit.disc(-182, BASE + i * 16 + (1 - fallen) * 60, 6, 27, 14.4, disk);
    }

    const query = (x: number, size: number) => {
      kit.ball(x, BASE + 8, RAIL.z, size, { glow: 1.1 });
      kit.glow([x, BASE + 8, RAIL.z + 4], size * 14, 0.85);
    };
    const cleared = glide(seconds, CLEARS_AT, CLEARS_AT + 0.4);
    const raisedAtOnce = settle(seconds, SINGLE_AT + 0.26, SINGLE_AT + 0.95);
    INCOME.forEach((income, i) => {
      const leavesAt = SLOW_FROM + i * SLOW_EVERY;
      const arrivesAt = leavesAt + slowTrip(i);
      const travelled = (seconds - leavesAt) / slowTrip(i);
      if (travelled > 0 && travelled < 1) query(mix(RAIL.from, barX(i), travelled), 5);
      const level = settle(seconds, arrivesAt, arrivesAt + 0.55) * (1 - cleared) + raisedAtOnce;
      const bar = (x: number, height: number, color: Rgb) =>
        kit.lay(x, BASE, -4, 20, 34, 3 + height * level, { radius: 6, bevel: 1.5 + clamp(level) * 0.7, color, fade });
      bar(barX(i) - 11, income, palette.cream);
      bar(barX(i) + 11, EXPENSES[i] ?? 0, palette.coal);
    });
    const since = seconds < REPEATS_FROM ? seconds - SINGLE_AT : (seconds - REPEATS_FROM) % REPEATS_EVERY;
    const swept = since / SINGLE_TRIP;
    if (swept > 0 && swept < 1) query(mix(RAIL.from, RAIL_END, swept), 7.5);

    kit.hang(wires.left, { fade });
    kit.hang(wires.right, { fade });
    const sign = flip(seconds, CLEARS_AT + 0.25, CLEARS_AT + 0.95);
    kit.stand(-84, 124 + Math.sin(seconds * 1.05) * 1.5, -72, 200, 100, 12, {
      yaw: 0.22 + sign.angle,
      radius: 17,
      bevel: 3,
      isHigh: true,
      face: spots[sign.isTurned ? "fast" : "slow"],
      scale: clamp(settle(seconds, 0.3, 1)),
    });
  },
};
