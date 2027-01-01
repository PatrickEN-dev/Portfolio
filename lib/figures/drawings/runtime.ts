import { clamp } from "@/lib/scenes/math";
import type { Figure } from "../figure";
import { frames } from "../frames";
import { palette } from "../palette";
import { seal, warning } from "../sheet";
import { flip, glide, hop, settle } from "../timing";

/** "Looks after the system after it goes live": it is checked day after day, and the problem on the way gets solved. */
const DAYS = [0.9, 1.25, 1.6, 3.5, 3.85];
const BAD_DAY = 2;
const FIXED_FROM = 2.9;

export const runtime: Figure<"runtime"> = {
  frame: frames.runtime,
  view: { yaw: 0.5, pitch: 0.46, at: [-4, 18, 0] },
  pose: 4.8,
  reach: 190,
  playsOnce: true,
  waitsAt: 0.85,

  prints: () => ({ seal, warning }),

  build(kit, seconds, { spots }) {
    const trouble = glide(seconds, 1.7, 1.9) * (1 - glide(seconds, FIXED_FROM, FIXED_FROM + 0.3));
    for (let i = 0; i < 3; i++) {
      const risen = settle(seconds, i * 0.1, 0.7 + i * 0.1);
      const heat = i === 1 ? trouble : 0;
      const y = i * 16 * risen;
      kit.lay(-88, y, 0, 58, 46, 14.4, { radius: 7, bevel: 2.2, color: i % 2 ? palette.sand : palette.cream });
      const light = heat > 0.5 ? { glow: 0.95 } : { color: palette.green };
      kit.stand(-106, y + 4.8, 23.2, 8, 5, 1.6, { radius: 2.4, bevel: 0.5, ...light });
      kit.stand(-79, y + 5.8, 23.2, 24, 3, 1, { radius: 1.5, bevel: 0.3, color: palette.stone });
      kit.glow([-106, y + 7, 30], 40, 0.7 * heat);
    }

    const laid = settle(seconds, 0.3, 1);
    kit.lay(32, 0, 20, 172 * clamp(laid + 0.02), 40, 6, { radius: 20, bevel: 2, fade: 1 - clamp(laid * 2) });
    DAYS.forEach((from, i) => {
      const shown = settle(seconds, from, from + 0.6);
      if (shown <= 0) return;
      const isBadDay = i === BAD_DAY;
      const fixed = isBadDay ? flip(seconds, FIXED_FROM, FIXED_FROM + 0.5) : { isTurned: true, angle: 0 };
      const x = -30 + i * 32.1;
      kit.badge([x, 20 + (isBadDay ? hop((seconds - FIXED_FROM) / 0.5, 9) : 0), 20], 27, {
        yaw: 0.3 + fixed.angle,
        scale: shown,
        face: spots[fixed.isTurned ? "seal" : "warning"],
      });
      if (!isBadDay) return;
      kit.glow([x, 20, 32], 66, 0.45 * trouble);
      // The day keeps a ring around it: solved, not hidden.
      const ringed = settle(seconds, 3.2, 3.8);
      if (ringed > 0) kit.piece({ at: [x + 2, 20, 20] }, [0, 0, 0], null, 34, 34, 5, { radius: 17, bevel: 1.4, metal: 0.3, scale: ringed });
    });
  },
};
