import { clamp } from "@/lib/scenes/math";
import type { Figure } from "../figure";
import { frames } from "../frames";
import { ink, palette } from "../palette";
import { seal, word } from "../sheet";
import { flip, glide, hop, settle } from "../timing";

/** "Fast delivery in systems I don't know yet": the way through lights up, and the question at the end becomes a delivery. */
const COLUMNS = 7;
const ROWS = 4;
const TILE = 32;
const PATH = [[0, 2], [1, 2], [1, 1], [2, 1], [3, 1], [3, 2], [4, 2], [5, 2], [5, 1], [6, 1]];

export const onboarding: Figure<"onboarding"> = {
  frame: frames.onboarding,
  view: { yaw: 0.5, pitch: 0.46, at: [0, 3, 0] },
  pose: 3.2,
  reach: 190,
  playsOnce: true,
  waitsAt: 0.85,

  prints: () => ({ seal, question: word(24, 24, "?", { paper: palette.coal, color: ink.peach, size: 17.5, weight: 700 }) }),

  build(kit, seconds, { spots }) {
    for (let i = 0; i < COLUMNS * ROWS; i++) {
      const column = i % COLUMNS;
      const row = Math.floor(i / COLUMNS);
      const step = PATH.findIndex(([x, y]) => x === column && y === row);
      const risen = settle(seconds, (column + row) * 0.03, 0.5 + (column + row) * 0.03);
      const lit = step < 0 ? 0 : glide(seconds, 0.9 + step * 0.13, 1.15 + step * 0.13);
      const found = step === PATH.length - 1 ? { color: palette.green } : { metal: 0.3 };
      kit.lay((column - 3) * TILE, lit * 7 + hop(lit, 7), (row - 1.5) * TILE, 28, 28, 9 * clamp(risen) + 1, {
        radius: 7,
        bevel: 2,
        ...(lit > 0.5 ? found : { color: palette.coal }),
      });
    }
    const shown = settle(seconds, 0.4, 1);
    if (shown <= 0) return;
    const answered = flip(seconds, 2.2, 2.8);
    kit.badge([96, 46 + hop((seconds - 2.2) / 0.6, 8), -16], 29, {
      yaw: 0.4 + answered.angle,
      scale: shown,
      face: spots[answered.isTurned ? "seal" : "question"],
    });
  },
};
