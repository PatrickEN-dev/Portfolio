import type { Figure } from "../figure";
import { frames } from "../frames";
import { ink, palette } from "../palette";
import { word } from "../sheet";
import { turned } from "../vectors";

/** "Weighs the technical trade-off against the business cost": code on one side, coins on the other. */
const ARM = 78;
const TOP = 86;

export const business: Figure<"business"> = {
  frame: frames.business,
  view: { yaw: 0.1, pitch: 0.24, at: [0, 48, 0] },
  pose: 4.6,
  reach: 190,
  playsOnce: true,
  waitsAt: 0.85,

  prints: () => ({ code: word(25, 23, "</>", { paper: palette.coal, color: ink.peach, size: 12, weight: 700 }) }),

  build(kit, seconds, { spots }) {
    const since = Math.max(0, seconds - 0.7);
    const tilt = Math.exp(-since * 1.05) * Math.cos(since * 3.6) * 0.26;
    kit.disc(0, 0, 0, 30, 7, { bevel: 2.4, color: palette.coal });
    kit.disc(0, 7, 0, 4, 78, { bevel: 1.4, metal: 0.26 });
    kit.piece({ at: [0, TOP, 0] }, [0, 0, 0], turned("z", tilt), ARM * 2 + 12, 7, 9, { radius: 3.5, bevel: 1.8, metal: 0.26 });
    kit.ball(0, TOP + 2, 0, 7, { metal: 0.22 });

    for (const side of [-1, 1]) {
      const x = side * ARM * Math.cos(tilt);
      const y = TOP + side * ARM * Math.sin(tilt);
      for (const lean of [-1, 1]) {
        kit.piece({ at: [x + lean * 11, y - 23, 0] }, [0, 0, 0], turned("z", lean * 0.44), 1.8, 50, 1.8, { radius: 0.9, bevel: 0.5, metal: 0.3 });
      }
      kit.disc(x, y - 50, 0, 27, 5, { bevel: 1.8 });
      if (side < 0) {
        kit.lay(x, y - 45, 0, 27, 27, 26, { radius: 6, bevel: 2.4, color: palette.coal });
        kit.stand(x, y - 44, 13.2, 25, 23, 0.8, { radius: 3, bevel: 0, face: spots.code });
      } else {
        for (let i = 0; i < 4; i++) kit.disc(x, y - 45 + i * 6.4, 0, 15, 5.8, { bevel: 1.5, metal: 0.24 });
      }
    }
  },
};
