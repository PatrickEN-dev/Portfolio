import { clamp, mix } from "@/lib/scenes/math";
import type { Figure } from "../figure";
import { frames } from "../frames";
import { ink, palette } from "../palette";
import { seal, word } from "../sheet";
import { glide, settle } from "../timing";

/** "I understand the business problem before choosing the solution." Out of three, the one that fits goes in. */
const DROPS_AT = 2.2;
const DROP_SECONDS = 0.34;

export const product: Figure<"product"> = {
  frame: frames.product,
  view: { yaw: 0.38, pitch: 0.34, at: [0, 48, 0] },
  pose: 4,
  reach: 200,
  playsOnce: true,
  waitsAt: 0.95,

  prints: (copy) => ({
    problem: word(92, 46, copy.problem, { paper: palette.coal, color: ink.peach, size: 17 }),
    solution: word(64, 42, copy.solution, { paper: palette.wood, color: ink.white, size: 13.8 }),
    seal,
  }),

  build(kit, seconds, { spots }) {
    const problem = { at: [0, 0, 0], scale: settle(seconds, 0, 0.6) } as const;
    const block = { radius: 10, bevel: 3.4, color: palette.coal };
    kit.stand(-70, 0, 0, 92, 46, 56, { ...block, face: spots.problem }, problem);
    kit.stand(70, 0, 0, 52, 46, 56, block, problem);
    kit.stand(10, 0, 0, 96, 11, 52, { radius: 3, bevel: 2, color: palette.coal }, problem);
    const need = glide(seconds, 0.45, 0.85) * (1 - glide(seconds, 2.5, 2.7));
    if (need > 0.02) {
      kit.lay(10, 11, 0, 62, 48, 1.2, { radius: 4, bevel: 0.3, glow: need });
      kit.glow([10, 28, 14], 130, 0.62 * need * (0.82 + 0.18 * Math.sin(seconds * 7)));
    }

    const option = (i: number) => {
      const shown = settle(seconds, 0.25 + i * 0.12, 0.9 + i * 0.12);
      return { hover: Math.sin(seconds * 1.4 + i * 1.9) * 1.6 + (1 - shown) * 16, fade: 1 - clamp(shown * 3) };
    };
    const [round, right, long] = [option(0), option(1), option(2)];
    kit.disc(-64, 69 + round.hover, 0, 21, 32, { bevel: 3.2, fade: round.fade });
    kit.stand(84, 74 + long.hover, 0, 62, 22, 34, { radius: 11, bevel: 3, fade: long.fade });

    const chosen = glide(seconds, 1.5, 2);
    const fallen = clamp((seconds - DROPS_AT) / DROP_SECONDS) ** 2;
    const since = seconds - DROPS_AT - DROP_SECONDS;
    const bounce = since < 0 ? 0 : Math.exp(-9 * since) * Math.abs(Math.sin(since * 15)) * 9;
    const y = mix(67 + right.hover * (1 - chosen) + chosen * 5, 11, fallen) + bounce;
    const solution = chosen > 0.5 ? { face: spots.solution } : {};
    kit.stand(10, y, 0, 64, 42, 48, { radius: 9, bevel: 3, fade: right.fade, ...solution });
    if (since >= 0) kit.glow([10, 34, 40], 170, 0.55 * Math.exp(-5 * since));
    const sealed = settle(seconds, 2.75, 3.3);
    if (sealed > 0) kit.badge([70, 23, 31], 27, { scale: sealed, face: spots.seal });
  },
};
