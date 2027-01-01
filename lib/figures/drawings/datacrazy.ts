import { clamp, mix, random } from "@/lib/scenes/math";
import type { Figure } from "../figure";
import { frames } from "../frames";
import { palette } from "../palette";
import { plate, seal } from "../sheet";
import { glide, settle } from "../timing";
import { turned } from "../vectors";

/** Each company that joins gets its own walls, and each message reaches only the right space. */
const COLUMNS = 6;
const ROWS = 4;
const CELL = { width: 62, depth: 50 };
const WIDTH = COLUMNS * CELL.width;
const DEPTH = ROWS * CELL.depth;
const BASE = 16;
const WALL_HEIGHT = 27;
/** The walls in front are lower, or they would hide the companies behind them. */
const FRONT_WALL = 0.62;
const COLUMN_SECONDS = 0.34;
const MESSAGES_FROM = 4;
const MESSAGE_SECONDS = 1.7;
const MESSAGES_TO = [8, 15, 3, 19, 12, 22, 5, 16];

const companies = Array.from({ length: COLUMNS * ROWS }, (_, i) => {
  const column = i % COLUMNS;
  const row = Math.floor(i / COLUMNS);
  const tone = random(i + 21);
  return {
    x: (column - (COLUMNS - 1) / 2) * CELL.width,
    z: (row - (ROWS - 1) / 2) * CELL.depth,
    height: 21 + Math.floor(random(i + 7) * 3) * 6,
    color: tone > 0.74 ? palette.coal : tone > 0.44 ? palette.wood : palette.cream,
    landsAt: 0.6 + column * COLUMN_SECONDS + row * 0.07,
  };
});

export const datacrazy: Figure<"datacrazy"> = {
  frame: frames.datacrazy,
  view: { yaw: 0.44, pitch: 0.56, at: [-4, 76, 0] },
  pose: 6.2,
  reach: 420,

  prints: (copy) => ({
    sign: plate(212, 96, { label: copy.companies, value: copy.isolation, valueSize: 0.285, labelSize: 0.18 }),
    seal,
  }),

  build(kit, seconds, { spots }) {
    const fade = 1 - clamp(settle(seconds, 0.05, 0.8) * 2);
    kit.lay(0, 0, 0, WIDTH + 26, DEPTH + 26, BASE, { radius: 22, bevel: 3, color: palette.coal, fade });
    kit.lay(0, BASE - 0.6, 0, WIDTH + 4, DEPTH + 4, 1.4, { radius: 6, bevel: 0.4, color: palette.stone, fade });

    const since = seconds - MESSAGES_FROM;
    const message = Math.max(0, since % MESSAGE_SECONDS) / MESSAGE_SECONDS;
    const target = since < 0 ? undefined : companies[MESSAGES_TO[Math.floor(since / MESSAGE_SECONDS) % MESSAGES_TO.length] ?? 0];
    for (const company of companies) {
      const { x, z, height, color, landsAt } = company;
      const landed = glide(seconds, landsAt - 0.34, landsAt);
      if (landed <= 0) continue;
      const reached = company === target ? glide(message, 0.34, 0.44) * (1 - glide(message, 0.7, 1)) : 0;
      kit.lay(x, BASE + 0.6 + (1 - landed * landed) * 96 + reached * 5, z, 30, 27, height, {
        radius: 7,
        bevel: 2.6,
        color,
        lit: reached * 0.4,
        fade: 1 - clamp(landed * 2.5),
      });
    }

    // The walls grow along with the column that arrives. Each one is a little lower than the next, so that none flickers.
    const wall = { radius: 1.6, bevel: 1.2, color: palette.sand };
    const grown = clamp((seconds - 0.35) / (COLUMNS * COLUMN_SECONDS + 0.3));
    const raised = settle(seconds, 0.3, 0.9);
    for (let i = 0; i <= ROWS && grown > 0; i++) {
      const height = WALL_HEIGHT * raised * (i === ROWS ? FRONT_WALL : 1) - 0.3 * i;
      kit.lay(-WIDTH / 2 + (WIDTH * grown) / 2, BASE, (i - ROWS / 2) * CELL.depth, WIDTH * grown + 4, 4, height, wall);
    }
    for (let i = 0; i <= COLUMNS; i++) {
      const from = i ? 0.66 + (i - 1) * COLUMN_SECONDS : 0.3;
      const risen = settle(seconds, from, from + 0.6);
      if (risen <= 0.02) continue;
      const height = WALL_HEIGHT * risen * (i === COLUMNS ? FRONT_WALL : 1) - 0.15;
      kit.lay((i - COLUMNS / 2) * CELL.width, BASE, 0, 4, DEPTH + 4, height, wall);
    }

    if (target && message < 0.42) {
      const y = mix(190, BASE + target.height + 12, glide(message, 0, 0.4));
      const shown = clamp(message * 14);
      kit.ball(target.x, y, target.z, 7, { glow: 1.1, fade: 1 - shown });
      kit.glow([target.x, y, target.z], 62, 0.8 * shown);
    }

    for (const x of [-62, 62]) kit.lay(x - 76, 0, -DEPTH / 2 - 34 - x * 0.24, 5, 5, 104, { radius: 2.5, metal: 0.26, fade });
    const sign = {
      at: [-76, 146 + Math.sin(seconds * 1.05) * 1.5, -DEPTH / 2 - 28],
      turn: turned("y", 0.24),
      scale: clamp(settle(seconds, 0.3, 1)),
    } as const;
    kit.stand(0, -48, 0, 212, 96, 12, { radius: 17, bevel: 3, isHigh: true, face: spots.sign }, sign);
    const sealed = settle(seconds, 2.7, 3.3);
    if (sealed > 0) {
      const look = { radius: 16, bevel: 2, isHigh: true, face: spots.seal, scale: sealed };
      kit.piece(sign, [96, 40, 9], null, 32, 32, 8, look);
    }
  },
};
