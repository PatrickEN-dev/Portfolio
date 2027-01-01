import { clamp, mix } from "@/lib/scenes/math";
import type { Figure } from "../figure";
import { frames } from "../frames";
import { ink, palette } from "../palette";
import { word, type Spot } from "../sheet";
import { glide, hop, settle } from "../timing";

/** "How will it scale?" Requests leave the API and wait in line. When it fills up, two more services start and it empties. */
const SERVICES = [
  { x: 72, z: -25, startsAt: 0.25 },
  { x: 72, z: 25, startsAt: 0.35 },
  { x: 118, z: -25, startsAt: 2.75 },
  { x: 118, z: 25, startsAt: 2.93 },
] as const;
const REQUESTS = [
  { leavesAt: 1.35, goesTo: 0 },
  { leavesAt: 2, goesTo: 1 },
  { leavesAt: 2.65, goesTo: 0 },
  { leavesAt: 3.35, goesTo: 2 },
  { leavesAt: 3.5, goesTo: 3 },
  { leavesAt: 3.65, goesTo: 1 },
  { leavesAt: 3.9, goesTo: 0 },
  { leavesAt: 4.05, goesTo: 2 },
] as const;
const PLACE_IN_LINE = 15.4;

export const architecture: Figure<"architecture"> = {
  frame: frames.architecture,
  view: { yaw: 0.5, pitch: 0.46, at: [9, 19, 0] },
  pose: 4.9,
  reach: 200,
  playsOnce: true,
  waitsAt: 0.95,

  prints: (copy) => ({
    api: word(56, 46, copy.api, { paper: palette.wood, color: ink.white, size: 21 }),
    queue: word(50, 25, copy.queue, { size: 15 }),
    services: word(80, 25, copy.services, { size: 15 }),
  }),

  build(kit, seconds, { spots }) {
    const laid = settle(seconds, 0.12, 0.75);
    const fade = 1 - clamp(laid * 2.5);
    const api = { at: [-108, 0, 0], scale: settle(seconds, 0, 0.6) } as const;
    kit.stand(0, 0, 0, 56, 46, 50, { radius: 11, bevel: 3.2, face: spots.api }, api);
    kit.lay(-20, 0, 0, 104 * laid, 30, 6, { radius: 10, bevel: 1.8, color: palette.sand, fade });
    const sign = (x: number, y: number, z: number, width: number, face: Spot | undefined) => {
      kit.lay(x, 0, z, 3.6, 3.6, (y + 3) * laid, { radius: 1.8, bevel: 0.6, metal: 0.28 });
      kit.stand(x, y * laid, z, width, 25, 6, { radius: 8, bevel: 1.7, face, fade });
    };
    sign(-20, 38, -25, 50, spots.queue);
    sign(91, 46, -54, 80, spots.services);

    for (const { x, z, startsAt } of SERVICES) {
      const started = settle(seconds, startsAt, startsAt + 0.6);
      if (started <= 0) continue;
      kit.lay(0, 0, 0, 38, 38, 30, { radius: 9, bevel: 2.8, color: palette.coal }, { at: [x, 0, z], scale: started });
      if (started > 0.9) kit.stand(x - 9, 12, z + 19.2, 10, 5, 1.2, { radius: 2.5, bevel: 0.4, color: palette.green });
    }

    REQUESTS.forEach(({ leavesAt, goesTo }, i) => {
      const bornAt = 0.7 + i * 0.2;
      if (seconds < bornAt) return;
      const ahead = REQUESTS.slice(0, i).reduce((sum, other) => sum + 1 - glide(seconds, other.leavesAt, other.leavesAt + 0.25), 0);
      const waiting = mix(-84, 20 - ahead * PLACE_IN_LINE, glide(seconds, bornAt, bornAt + 0.42));
      const left = glide(seconds, leavesAt, leavesAt + 0.4);
      const service = SERVICES[goesTo];
      kit.lay(mix(waiting, service.x - 8, left), 6 + hop(left, 9), service.z * left, 12.6, 12.6, 12.6, {
        radius: 3.6,
        bevel: 1.5,
        metal: 0.3,
        fade: clamp((left - 0.86) * 8),
      });
    });
  },
};
