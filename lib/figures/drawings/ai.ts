import { clamp, mix } from "@/lib/scenes/math";
import type { Figure } from "../figure";
import { frames } from "../frames";
import { curve } from "../meshes";
import { ink, palette } from "../palette";
import { dot, seal, write, type Print } from "../sheet";
import type { Wire } from "../studio";
import { flip, glide, hop, settle } from "../timing";
import { turned, type Vector } from "../vectors";

/** "Multi-step agents, RAG with knowledge bases, context validation": it looks up, checks, and only then answers. */
const STEPS = [-20, 55, 130] as const;
const STARTS_AT = 1.15;
const LINKS: readonly (readonly [Vector, ...Vector[]])[] = [
  [[-74, 15, -5], [-64, 8, -2], [-48, 6, 0]],
  [[8, 6, 0], [27, 6, 0]],
  [[83, 6, 0], [102, 6, 0]],
];
const BUBBLE = { width: 62, height: 42 };

const chip = (text: string): Print => ({
  width: 68,
  height: 68,
  paper: palette.coal,
  draw(pen) {
    pen.strokeStyle = "#b87742";
    pen.lineWidth = 2;
    pen.beginPath();
    pen.roundRect(9, 9, 50, 50, 7);
    pen.stroke();
    write(pen, text, 34, 45.5, 32, ink.peach, { align: "center", weight: 700, tracking: 0.01, max: 44 });
  },
});

const pending: Print = {
  width: 24,
  height: 24,
  paper: palette.stone,
  draw(pen) {
    pen.strokeStyle = ink.white;
    pen.lineWidth = 2.4;
    pen.beginPath();
    pen.arc(12, 12, 6, 0, Math.PI * 2);
    pen.stroke();
  },
};

const typing: Print = {
  ...BUBBLE,
  paper: palette.coal,
  draw(pen) {
    pen.globalAlpha = 0.55;
    for (const x of [20, 31, 42]) dot(pen, x, 21, 3, ink.peach);
  },
};

const answer: Print = {
  ...BUBBLE,
  paper: palette.coal,
  draw(pen) {
    pen.fillStyle = ink.peach;
    for (const [y, width] of [[10.5, 42], [19, 34], [27.5, 22]] as const) {
      pen.beginPath();
      pen.roundRect(10, y, width, 4, 2);
      pen.fill();
    }
  },
};

export const ai: Figure<"ai", { links: Wire[] }> = {
  frame: frames.ai,
  view: { yaw: 0.44, pitch: 0.38, at: [17, 27, 0] },
  pose: 4.4,
  reach: 200,
  playsOnce: true,
  waitsAt: 0.95,

  prints: (copy) => ({ chip: chip(copy.chip), seal, pending, typing, answer }),

  wires: (make) => ({ links: LINKS.map((points) => make(curve(points, 10), 2.3)) }),

  build(kit, seconds, { spots, wires }) {
    const brain = { at: [-101, 0, 0], turn: turned("y", 0.14), scale: settle(seconds, 0, 0.6) * 0.8 } as const;
    const pin = { radius: 1.8, bevel: 0.7, metal: 0.26 };
    for (const along of [-18, 0, 18]) {
      for (const y of [0, 72]) kit.stand(along, y, 0, 6.5, 12, 6, pin, brain);
      for (const x of [-36, 36]) kit.stand(x, 38.5 + along, 0, 12, 6.5, 6, pin, brain);
    }
    kit.stand(0, 8, 0, 68, 68, 13, { radius: 11, bevel: 3, face: spots.chip }, brain);

    STEPS.forEach((x, i) => {
      const shown = settle(seconds, 0.2 + i * 0.12, 0.85 + i * 0.12);
      if (shown <= 0) return;
      const calledAt = STARTS_AT + i;
      const isReached = glide(seconds, calledAt + 0.4, calledAt + 0.8);
      const fade = 1 - clamp(shown * 3);
      const low = (1 - shown) * 24;
      const link = wires.links[i];
      if (link) kit.hang(link, { to: clamp((seconds - 0.45 - i * 0.12) / 0.4), hasShadow: false });
      kit.lay(x, low, 0, 58, 50, 8, { radius: 14, bevel: 2.4, color: palette.sand, fade });

      if (i === 0) {
        const book = { radius: 4.5, bevel: 1.8, fade };
        const opened = (isReached - glide(seconds, calledAt + 1, calledAt + 1.4)) * 11;
        kit.lay(x, 8 + low, 0, 42, 33, 7.6, { ...book, color: palette.coal });
        kit.lay(x, 17 + low, 0, 42, 33, 7.6, { ...book, metal: 0.3 });
        kit.lay(x, 26 + low + opened, 0, 42, 33, 7.6, book);
      } else if (i === 1) {
        const checked = flip(seconds, calledAt + 0.4, calledAt + 0.85);
        kit.badge([x, 29 + low, 0], 40, {
          yaw: 0.18 + checked.angle,
          face: spots[checked.isTurned ? "seal" : "pending"],
          fade,
        });
      } else {
        const bubble = { at: [x, 15 + low + hop((seconds - calledAt - 0.4) / 0.5, 7), 0], turn: turned("y", 0.16) } as const;
        kit.piece(bubble, [-17, 1, 0], turned("z", Math.PI / 4), 13, 13, 7, { radius: 2.4, bevel: 1.2, color: palette.coal, fade });
        const face = spots[isReached > 0.5 ? "answer" : "typing"];
        kit.stand(0, 0, 0, BUBBLE.width, BUBBLE.height, 10, { radius: 11, bevel: 2.6, face, fade }, bubble);
      }

      const travelled = (seconds - calledAt) / 0.45;
      const from = LINKS[i]?.[0];
      const to = LINKS[i]?.at(-1);
      if (from && to && travelled > 0 && travelled < 1) {
        const at: Vector = [mix(from[0], to[0], travelled), mix(from[1], to[1], travelled) + 2, mix(from[2], to[2], travelled)];
        kit.ball(...at, 5, { glow: 1.1 });
        kit.glow(at, 50, 0.85);
      }
      kit.glow([x, 24, 18], 120, 0.36 * isReached * (1 - glide(seconds, calledAt + 0.9, calledAt + 1.2)));
    });
  },
};
