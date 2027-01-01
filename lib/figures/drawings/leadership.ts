import { clamp, mix } from "@/lib/scenes/math";
import type { Figure } from "../figure";
import { frames } from "../frames";
import { ink, palette } from "../palette";
import { seal, write } from "../sheet";
import { glide, hop, settle } from "../timing";

/** "I led a team, with sprints, tasks and dailies." Each jump of a person moves one of the tasks on the board. */
const COLUMNS = [-66, 0, 66] as const;
const ROWS = [50, 30, 10] as const;
const CREW = [
  { x: -70, scale: 1.2, look: { metal: 0.28 } },
  { x: -16, scale: 1.06, look: { color: palette.stone } },
  { x: 26, scale: 1.06, look: { color: palette.sand } },
  { x: 68, scale: 1.06, look: { color: palette.stone } },
] as const;
const LEAD = 0;
const TASKS = [
  { from: [1, 0], to: [2, 1], at: 1.1, by: 1, isMain: true },
  { from: [0, 0], to: [1, 0], at: 1.75, by: 2, isMain: false },
  { from: [1, 1], to: [2, 2], at: 2.4, by: 3, isMain: true },
  { from: [0, 1], to: [1, 1], at: 3.05, by: 1, isMain: false },
] as const;
const ALREADY_DONE = { column: 2, row: 0 } as const;
const TASK = { radius: 4.4, bevel: 1.3 };

export const leadership: Figure<"leadership"> = {
  frame: frames.leadership,
  view: { yaw: 0.3, pitch: 0.24, at: [2, 58.5, 0] },
  pose: 4.2,
  reach: 200,
  playsOnce: true,
  waitsAt: 0.95,

  prints: (copy) => ({
    board: {
      width: 212,
      height: 88,
      paper: palette.coal,
      draw(pen) {
        [copy.toDo, copy.doing, copy.done].forEach((name, i) =>
          write(pen, name, 106 + (COLUMNS[i] ?? 0), 15.5, 13, ink.ivory, { align: "center", max: 57 }),
        );
        pen.strokeStyle = "rgb(244 199 157 / .2)";
        pen.lineWidth = 1;
        for (const x of [73, 139]) pen.strokeRect(x, 7, 0, 74);
      },
    },
    seal,
  }),

  build(kit, seconds, { spots }) {
    const risen = settle(seconds, 0, 0.7);
    const board = { at: [0, 30 * risen, -16], scale: risen } as const;
    for (const x of [-84, 84]) kit.lay(x, 0, -16, 5, 5, 40 * risen, { radius: 2.5, bevel: 0.7, metal: 0.27 });
    kit.stand(0, 0, 0, 212, 88, 9, { radius: 11, bevel: 2.6, face: spots.board }, board);

    const fadeOf = (i: number) => 1 - clamp(settle(seconds, 0.3 + i * 0.07, 0.85 + i * 0.07) * 2.5);
    TASKS.forEach(({ from, to, at, isMain }, i) => {
      const moved = glide(seconds, at, at + 0.6);
      const x = mix(COLUMNS[from[0]], COLUMNS[to[0]], moved);
      const y = mix(ROWS[from[1]], ROWS[to[1]], moved);
      const look = { ...TASK, ...(isMain ? { metal: 0.3 } : {}), fade: fadeOf(i) };
      kit.stand(x, y, 5.5 + hop(moved, 16), 54, 16.5, 5, look, board);
    });
    const done = { ...TASK, metal: 0.3, fade: fadeOf(TASKS.length) };
    kit.stand(COLUMNS[ALREADY_DONE.column], ROWS[ALREADY_DONE.row], 5.5, 54, 16.5, 5, done, board);

    CREW.forEach(({ x, scale, look }, i) => {
      const shown = settle(seconds, 0.35 + i * 0.1, 0.95 + i * 0.1);
      if (shown <= 0) return;
      const isLead = i === LEAD;
      const jump = TASKS.reduce((y, { at, by }) => y + (isLead || by === i ? hop((seconds - at) / 0.5, isLead ? 3 : 7) : 0), 0);
      kit.person(x, jump + (1 - shown) * 20, 30, scale, { ...look, fade: 1 - clamp(shown * 3) });
    });
    const sealed = settle(seconds, 3.1, 3.6);
    if (sealed > 0) kit.badge([97, 48.5, -5], 24, { yaw: 0.1, scale: sealed, face: spots.seal });
  },
};
