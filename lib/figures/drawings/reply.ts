import { clamp } from "@/lib/scenes/math";
import type { Figure } from "../figure";
import { frames } from "../frames";
import { ink, palette } from "../palette";
import { write, type Print } from "../sheet";
import { settle } from "../timing";
import { turned } from "../vectors";

/** The company writes and the reply comes. The deadline is the one the section promises. */
const REPLIES_AT = 2.1;

const question = (width: number, height: number, name: string, text: string): Print => ({
  width,
  height,
  paper: palette.slate,
  draw(pen) {
    write(pen, name, 20, height * 0.36, 14, ink.tan, { weight: 550, tracking: 0, max: width - 40 });
    write(pen, text, 19, height * 0.74, 26, ink.ivory, { weight: 640, tracking: -0.035, max: width - 38 });
  },
});

const answer = (width: number, height: number, name: string, text: string, note: string): Print => ({
  width,
  height,
  paper: palette.cream,
  draw(pen) {
    write(pen, name, 20, height * 0.28, 14, ink.brown, { weight: 550, tracking: 0 });
    write(pen, text, 19, height * 0.59, 26, ink.black, { weight: 640, tracking: -0.035, max: width - 38 });
    write(pen, note, 20, height * 0.83, 15, ink.brown, { weight: 550, tracking: 0, max: width - 40 });
  },
});

export const reply: Figure<"reply"> = {
  frame: frames.reply,
  view: { yaw: 0.34, pitch: 0.16, at: [0, 128, 0] },
  pose: 5,
  reach: 420,
  isAlwaysDark: true,

  prints: (copy) => ({
    question: question(246, 82, copy.company, copy.opening),
    answer: answer(282, 104, "Patrick", copy.answer, copy.when),
  }),

  build(kit, seconds, { spots }) {
    const bubbles = [
      { name: "question", x: -82, y: 160, z: -46, width: 246, height: 82, side: -1, color: palette.slate, from: 0.2 },
      { name: "answer", x: 56, y: 30, z: 50, width: 282, height: 104, side: 1, color: palette.cream, from: REPLIES_AT },
    ] as const;
    for (const { name, x, y, z, width, height, side, color, from } of bubbles) {
      const arrived = settle(seconds, from, from + 0.9);
      if (arrived <= 0) continue;
      const away = side * (1 - arrived);
      const bubble = {
        at: [x + away * 120, y + Math.sin(seconds * 1.05 + x) * 2.4, z],
        turn: turned("y", 0.2 + away * 0.9),
        scale: 0.7 + 0.3 * arrived,
      } as const;
      const fade = 1 - clamp(arrived * 1.8);
      kit.piece(bubble, [side * (width / 2 - 34), 2, -1], turned("z", Math.PI / 4), 26, 26, 11, { radius: 5, bevel: 2, color, fade });
      kit.stand(0, 0, 0, width, height, 15, { radius: 22, bevel: 4, face: spots[name], fade }, bubble);
    }

    const typing = clamp((seconds - 1.1) * 4) * (1 - clamp((seconds - REPLIES_AT) * 6));
    for (let i = 0; i < 3 && typing > 0.01; i++) {
      const jump = Math.max(0, Math.sin(seconds * 7 - i * 0.9)) * 9;
      kit.ball(38 + i * 24, 84 + jump, 50, 7, { metal: 0.3, fade: 1 - typing });
    }
    if (seconds > REPLIES_AT) kit.glow([56, 82, 30], 300, 0.22 * Math.exp(-(seconds - REPLIES_AT) * 1.4), { isBehind: true });
  },
};
