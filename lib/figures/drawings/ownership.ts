import { clamp, mix } from "@/lib/scenes/math";
import type { Figure } from "../figure";
import { frames } from "../frames";
import { ink, palette } from "../palette";
import { seal, word } from "../sheet";
import { glide, hop, settle } from "../timing";

/** "The stance of someone who carries the product through": whoever builds it takes it all the way to the user. */
const START = -98;
const END = 12;

export const ownership: Figure<"ownership"> = {
  frame: frames.ownership,
  view: { yaw: 0.5, pitch: 0.46, at: [0, 24, 0] },
  pose: 4.2,
  reach: 190,
  playsOnce: true,
  waitsAt: 0.85,

  prints: () => ({ seal, code: word(30, 30, "</>", { paper: palette.coal, color: ink.peach, size: 14, weight: 700 }) }),

  build(kit, seconds, { spots }) {
    const laid = settle(seconds, 0, 0.7);
    const fade = 1 - clamp(laid * 2.5);
    const walked = glide(seconds, 0.95, 2.9);
    const x = mix(START, END, walked);
    kit.lay(4, 0, 0, 238 * clamp(laid + 0.02), 38, 6, { radius: 19, bevel: 2, fade });
    if (walked > 0.01) kit.lay((x - 102) / 2, 5.6, 0, x + 114, 12, 1.4, { radius: 6, bevel: 0.4, metal: 0.3 });
    for (const stop of [-44, 12]) {
      if (stop > x + 62) kit.lay(stop, 5.6, 0, 12, 12, 1.2, { radius: 6, bevel: 0.4, color: palette.stone, fade });
    }
    kit.person(x, 6 + Math.abs(Math.sin(walked * 12)) * 2.4 * (1 - walked), 0, 1.4, { metal: 0.28, fade });
    kit.stand(x + 42, 6, 0, 32, 32, 32, { radius: 7, bevel: 2.8, face: spots.code, fade });
    kit.person(104, 6 + hop((seconds - 3) / 0.5, 8), 0, 1.4, { color: palette.stone, fade });
    const sealed = settle(seconds, 3.05, 3.6);
    if (sealed > 0) kit.badge([54, 44 + sealed * 14, 0], 26, { yaw: 0.34, scale: sealed, face: spots.seal });
  },
};
