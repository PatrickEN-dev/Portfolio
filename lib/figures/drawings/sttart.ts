import { clamp, mix } from "@/lib/scenes/math";
import type { Figure } from "../figure";
import { frames } from "../frames";
import { css, ink, palette } from "../palette";
import { dot, plate, write, type Print } from "../sheet";
import { flip, glide, settle } from "../timing";
import { turned } from "../vectors";

/**
 * Two coins leave together, and each one takes the real time of a Pix confirmation: 5 s before, 0.9 s after. Of the 14 coins
 * of the infrastructure cost 1 is left, which is 7%.
 */
const STARTS_AT = 0.6;
const LAP_SECONDS = 9.6;
const BEFORE_SECONDS = 5;
const AFTER_SECONDS = 0.9;
const COINS = 14;
const TRACK = { from: -152, to: 48, length: 200, middle: -52 };
const PILE_X = -232;
const PLATE = { width: 148, height: 88 };
const PLATE_LOOK = { radius: 15, bevel: 2.6 };
const COIN_PAPER = [0.722, 0.467, 0.259] as const;
const FACING = 0.26;

const digit = (value: number): Print => ({
  width: 24,
  height: 40,
  paper: palette.coal,
  draw: (pen) => write(pen, String(value), 12, 33.6, 42, ink.amber, { align: "center", weight: 650, tracking: 0 }),
});

const coin: Print = {
  width: 40,
  height: 40,
  paper: COIN_PAPER,
  draw(pen) {
    pen.strokeStyle = "#e9b27d";
    pen.lineWidth = 1.6;
    pen.beginPath();
    pen.arc(20, 20, 15.4, 0, Math.PI * 2);
    pen.stroke();
    write(pen, "R$", 20, 25.2, 15, ink.white, { align: "center", weight: 700 });
  },
};

export const sttart: Figure<"sttart"> = {
  frame: frames.sttart,
  view: { yaw: 0.44, pitch: 0.42, at: [20, 84, 0] },
  pose: 6.4,
  reach: 420,

  prints: (copy) => {
    const numbers = { ...PLATE, labelSize: 0.165 };
    const separator = copy.pixTime.replace(/[\ds]/g, "");
    return {
      before: {
        ...PLATE,
        paper: palette.coal,
        draw(pen) {
          write(pen, copy.pixBefore, 13, 28, 14.5, ink.tan, { weight: 550, max: 122 });
          write(pen, separator, 36, 73, 42, ink.amber, { weight: 650 });
          write(pen, "s", 74, 73, 42, ink.amber, { weight: 650 });
        },
      },
      waiting: {
        ...PLATE,
        paper: palette.cream,
        draw(pen) {
          write(pen, copy.pixAfter, 13, 28, 14.5, ink.brown, { weight: 550, max: 122 });
          for (const x of [22, 40, 58]) dot(pen, x, 60, 5, css([0.79, 0.74, 0.663]));
        },
      },
      after: plate(PLATE.width, PLATE.height, { ...numbers, label: copy.pixAfter, value: copy.pixTime, isDone: true, valueSize: 0.475 }),
      costly: plate(PLATE.width, PLATE.height, { ...numbers, label: copy.cost, value: copy.costBefore, isDark: true, valueSize: 0.4 }),
      cheap: plate(PLATE.width, PLATE.height, { ...numbers, label: copy.cost, value: copy.costAfter, valueSize: 0.475 }),
      coin,
      ...Object.fromEntries(Array.from({ length: 10 }, (_, value) => [`digit${value}`, digit(value)])),
    };
  },

  build(kit, seconds, { spots }) {
    const since = Math.max(0, seconds - STARTS_AT);
    const lap = since % LAP_SECONDS;
    const isBack = since >= LAP_SECONDS ? clamp(lap / 0.35) : 1;
    const hasWon = lap >= AFTER_SECONDS;
    const hover = Math.sin(seconds * 1.2) * 1.6;
    const placed = settle(seconds, 0.2, 0.9);

    [{ z: -50, lasts: BEFORE_SECONDS }, { z: 50, lasts: AFTER_SECONDS }].forEach(({ z, lasts }, i) => {
      const travelled = clamp(lap / lasts);
      const risen = settle(seconds, i * 0.12, 0.6 + i * 0.12);
      const x = mix(TRACK.from, TRACK.to, travelled);
      kit.lay(TRACK.middle, -8 * (1 - risen), z, TRACK.length + 50, 50, 9, { radius: 25, bevel: 2.4 });
      kit.lay(TRACK.middle, 8.2, z, TRACK.length + 22, 20, 1.6, { radius: 10, bevel: 0.5, color: palette.stone });
      if (travelled > 0.004) {
        kit.lay((TRACK.from + x) / 2, 9, z, Math.max(20, x - TRACK.from + 20), 20, 1.8, { radius: 10, bevel: 0.5, metal: 0.3 });
      }
      const rolling = { at: [x, 30, z], turn: turned("z", -4 * Math.PI * travelled), scale: isBack } as const;
      kit.piece(rolling, [0, 0, 0], null, 40, 40, 9, { radius: 20, bevel: 2, face: spots.coin, color: palette.wood });
      if (travelled > 0 && travelled < 1) kit.glow([x, 30, z], 62, 0.35);
    });

    const post = (x: number, z: number, height: number) => {
      kit.lay(x, 0, z, 34, 34, 4, { radius: 17, metal: 0.3 });
      kit.lay(x, 4, z, 5, 5, height, { radius: 2.5, metal: 0.26 });
    };

    post(200, -56, 74);
    const before = { at: [200, 72 + hover, -50], turn: turned("y", FACING), scale: placed } as const;
    kit.stand(0, 0, 0, PLATE.width, PLATE.height, 11, { ...PLATE_LOOK, isHigh: true, face: spots.before }, before);
    const tenths = Math.floor(Math.min(BEFORE_SECONDS, lap) * 10 + 1e-6);
    for (const [value, x] of [[Math.floor(tenths / 10), -51], [tenths % 10, -12.5]] as const) {
      kit.stand(x, 9.5, 5.24, 24, 40, 0.6, { radius: 1, bevel: 0, isHigh: true, face: spots[`digit${value}`] }, before);
    }

    const cheer = 1 + 0.06 * Math.sin(Math.PI * clamp((lap - AFTER_SECONDS) / 0.4));
    const after = { at: [212, 6 - hover, 70], turn: turned("y", FACING), scale: placed * cheer } as const;
    kit.stand(0, 0, 0, PLATE.width, PLATE.height, 11, { ...PLATE_LOOK, face: spots[hasWon ? "after" : "waiting"] }, after);
    if (hasWon) kit.glow([212, 52, 82], 150, 0.4 * (1 - clamp((lap - AFTER_SECONDS) / 0.9)));

    // While the slow coin is still on its way, 13 of the 14 coins leave the pile.
    for (let i = 0; i < COINS; i++) {
      const leavesAt = 2.1 + (COINS - 1 - i) * 0.15;
      const gone = i ? glide(seconds, leavesAt, leavesAt + 0.5) : 0;
      if (gone >= 1) continue;
      const risen = settle(seconds, i * 0.03, 0.5 + i * 0.03);
      const x = PILE_X + Math.sin(i * 2.4) * 1.6 - gone * 20;
      const z = -8 + Math.cos(i * 1.7) * 1.6 - gone * 20;
      kit.disc(x, i * 9 * risen + gone * 42, z, 31, 8.4, { bevel: 1.9, metal: 0.27, fade: gone });
    }
    post(-128, -104, 84);
    const cost = flip(seconds, 4.3, 5);
    kit.stand(
      0, 0, 0, PLATE.width, PLATE.height, 11,
      { ...PLATE_LOOK, isHigh: true, face: spots[cost.isTurned ? "cheap" : "costly"] },
      { at: [-128, 82 - hover, -98], turn: turned("y", FACING + cost.angle), scale: placed },
    );
  },
};
