import { clamp } from "@/lib/scenes/math";
import type { Figure, FigureCopy } from "../figure";
import { frames } from "../frames";
import { ink, palette } from "../palette";
import { mark, write, type Print } from "../sheet";
import { glide, settle } from "../timing";

/** What production usually brings falls on a system. It gives way a little, keeps serving and settles each one. */
type Shape = { gap: number; load: number; length: number; columns: readonly number[]; lights: number };

const WIDE: Shape = { gap: 298, load: 208, length: 900, columns: [-388, -194, 0, 194, 388], lights: 11 };
const NARROW: Shape = { gap: 152, load: 144, length: 470, columns: [-198, 0, 198], lights: 6 };

const LOADS = [
  { name: "spike", startsAt: 1.3 },
  { name: "outage", startsAt: 2.6 },
  { name: "rule", startsAt: 3.9 },
] as const;
const FALL_SECONDS = 0.38;
const LOAD_HEIGHT = 76;
const DECK = { rest: 62, height: 46, depth: 128 };

const loadPrint = (width: number, text: string, isSettled: boolean): Print => ({
  width,
  height: LOAD_HEIGHT,
  paper: isSettled ? palette.cream : palette.coal,
  draw(pen) {
    mark(pen, 27, 25, 11.5, isSettled);
    write(pen, text, 15, LOAD_HEIGHT - 16, width < 180 ? 17.5 : 20, isSettled ? ink.black : ink.peach, { weight: 640, max: width - 28 });
  },
});

const sink = (since: number) => (since <= 0 ? 0 : -15 * Math.exp(-5.4 * since) * Math.sin(15 * since));

function shaped({ gap, load, length, columns, lights }: Shape): Pick<Figure<"resilience">, "prints" | "build"> {
  return {
    prints: (copy: FigureCopy<"resilience">) => ({
      system: {
        width: 216,
        height: 26,
        paper: palette.coal,
        draw: (pen) => write(pen, copy.system, 2, 19, 19, ink.ivory, { max: 212 }),
      },
      ...Object.fromEntries(
        LOADS.flatMap(({ name }) => [
          [name, loadPrint(load, copy[name], false)],
          [`${name}Settled`, loadPrint(load, copy[name], true)],
        ]),
      ),
    }),

    build(kit, seconds, { spots }) {
      const landings = LOADS.map(({ startsAt }) => startsAt + FALL_SECONDS);
      const deck = DECK.rest + landings.reduce((sum, landing) => sum + sink(seconds - landing), 0);
      const impact = Math.max(...landings.map((landing) => (seconds < landing ? 0 : Math.exp(-4.6 * (seconds - landing)))));
      columns.forEach((x, i) => {
        const risen = settle(seconds, i * 0.06, 0.6 + i * 0.06);
        if (risen <= 0) return;
        kit.disc(x, 0, 0, 27, 6, { bevel: 2, color: palette.sand, fade: 1 - clamp(risen * 3) });
        kit.disc(x, 5, 0, 15, Math.max(4, (deck - 4) * risen), { bevel: 2, metal: 0.27 });
        kit.glow([x, 26, 34], 96, 0.42 * impact);
      });

      const placed = settle(seconds, 0.35, 1.1);
      if (placed <= 0) return;
      const y = deck + (1 - placed) * 90;
      const fade = 1 - clamp(placed * 2.5);
      const front = DECK.depth / 2;
      kit.stand(0, y, 0, length, DECK.height, DECK.depth, { radius: 12, bevel: 5, color: palette.coal, fade });
      kit.stand(-length / 2 + 162, y + 16, front - 0.07, 216, 26, 0.2, { radius: 1, bevel: 0, face: spots.system, fade });
      kit.ball(-length / 2 + 36, y + 28.5, front + 1, 6, { color: palette.green, fade });

      // Visitors keep passing all the time, also during the impact.
      for (let i = 0; i < lights; i++) {
        const along = (seconds * 0.16 + i / lights + 0.021 * Math.sin(i * 7.1)) % 1;
        const x = -length / 2 + 34 + along * (length - 68);
        const isHere = clamp(Math.min(along, 1 - along) * 14) * (1 - fade);
        kit.ball(x, y + 9.5, front + 1.6, 3, { glow: 1.05, fade: 1 - isHere });
        kit.glow([x, y + 9.5, front + 4], 30, 0.55 * isHere);
      }

      LOADS.forEach(({ name, startsAt }, i) => {
        const age = seconds - startsAt;
        if (age <= 0) return;
        const landing = startsAt + FALL_SECONDS;
        const fallen = clamp(age / FALL_SECONDS);
        const turned = glide(seconds, landing + 0.5, landing + 1.1);
        const isSettled = turned > 0.5;
        const x = (i - 1) * gap;
        const top = y + DECK.height;
        kit.stand(x, top + 110 * (1 - fallen * fallen), 4, load, LOAD_HEIGHT, 82, {
          radius: 14,
          bevel: 4.4,
          yaw: Math.PI * (isSettled ? turned - 1 : turned) + 0.04 * (i - 1),
          face: spots[isSettled ? `${name}Settled` : name],
          fade: 1 - clamp(age * 9),
        });
        if (fallen >= 1) kit.glow([x, top, 50], load * 1.05, 0.5 * Math.exp(-6 * (seconds - landing)));
      });
    },
  };
}

export const resilience: Figure<"resilience"> = {
  frame: frames.resilience,
  view: { yaw: 0.2, pitch: 0.27, at: [0, 132, 0] },
  pose: 6.6,
  reach: 620,
  ...shaped(WIDE),
  narrow: { frame: [524, 376], view: { yaw: 0.3, pitch: 0.3, at: [0, 130, 0] }, pose: 6.6, reach: 420, ...shaped(NARROW) },
};
