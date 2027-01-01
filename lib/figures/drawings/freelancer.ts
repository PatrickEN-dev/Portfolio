import { clamp } from "@/lib/scenes/math";
import type { Figure } from "../figure";
import { frames } from "../frames";
import type { Look } from "../kit";
import { palette } from "../palette";
import { tag } from "../sheet";
import type { Wire } from "../studio";
import { flip, glide, settle } from "../timing";
import { combine, turned } from "../vectors";

/** A SaaS product built piece by piece: each step of the work brings its part, until it goes live and customers come. */
const STEPS = [
  { name: "requirements", at: 0.9 },
  { name: "architecture", at: 2.1 },
  { name: "database", at: 3.3 },
  { name: "live", at: 4.7 },
] as const;
const [REQUIREMENTS, ARCHITECTURE, DATABASE, LIVE] = STEPS.map(({ at }) => at) as [number, number, number, number];
const BARS = [26, 38, 33, 50, 62, 78];

export const freelancer: Figure<"freelancer", { link: Wire }> = {
  frame: frames.freelancer,
  view: { yaw: 0.44, pitch: 0.34, at: [4, 86, 0] },
  pose: 7.5,
  reach: 420,

  prints: (copy) =>
    Object.fromEntries(
      STEPS.map(({ name }) => [name, tag(176, 46, copy[name], { size: 0.46, isDark: name !== "live", isDone: name === "live" })]),
    ),

  wires: (make) => ({ link: make([[-180, 14, -34], [-120, 14, -34]], 2.4) }),

  build(kit, seconds, { spots, wires }) {
    const placed = settle(seconds, 0.1, 0.9);
    const live = glide(seconds, LIVE + 0.3, LIVE + 1);
    kit.lay(2, 0, 16, 476, 168, 9, { radius: 34, bevel: 2.6, color: palette.sand, fade: 1 - clamp(placed * 2) });
    const screen = { at: [22, 9 - (1 - placed) * 60, -18], turn: turned("y", 0.1) } as const;
    kit.stand(0, 0, 0, 312, 208, 12, { radius: 16, bevel: 3.2, fade: 1 - clamp(placed * 2) }, screen);

    const dock = (from: number, x: number, y: number, width: number, height: number, depth: number, look: Look) => {
      const near = settle(seconds, from, from + 0.75);
      if (near <= 0) return;
      const away = 1 - near;
      kit.stand(x, y + away * 34, 5.6 + depth / 2 + away * 130, width, height, depth, { bevel: 1.6, radius: 7, ...look, fade: 1 - clamp(near * 2.4) }, screen);
    };

    dock(REQUIREMENTS, 0, 180, 296, 20, 5, { color: palette.coal, radius: 9 });
    [{ metal: 0.3 }, { color: palette.sand }, { color: palette.stone }].forEach((look, i) =>
      dock(REQUIREMENTS + 0.15 + i * 0.05, -136 + i * 13, 186, 8, 8, 8, { ...look, radius: 4, bevel: 1 }),
    );
    dock(REQUIREMENTS + 0.2, -114, 10, 68, 162, 7, { color: palette.sand });
    for (let i = 0; i < 4; i++) {
      dock(REQUIREMENTS + 0.35 + i * 0.07, -114, 138 - i * 24, 46, 9, 10, { radius: 4, ...(i ? { color: palette.stone } : { metal: 0.3 }) });
    }

    for (let i = 0; i < 3; i++) {
      const isMain = i === 1;
      const from = ARCHITECTURE + i * 0.13;
      dock(from, -38 + i * 76, 126, 68, 46, 10, { color: isMain ? palette.wood : palette.cream });
      dock(from + 0.25, -52 + i * 76, 153, 28, 6, 13, { color: isMain ? palette.cream : palette.stone, radius: 3 });
      dock(from + 0.3, -46 + i * 76, 136, 40, 9, 13, { color: isMain ? palette.cream : palette.coal, radius: 4 });
    }

    for (let i = 0; i < 3; i++) {
      const fallen = settle(seconds, DATABASE + i * 0.14, DATABASE + 0.7 + i * 0.14);
      if (fallen > 0) kit.disc(-200, 9 + i * 17 + (1 - fallen) * 70, -34, 29, 15, { bevel: 3, color: palette.coal, fade: 1 - clamp(fallen * 2.2) });
    }
    kit.hang(wires.link, { to: clamp((seconds - DATABASE - 0.6) / 0.5), energy: 0.9 });
    dock(DATABASE + 0.2, 38, 10, 220, 108, 5, { color: palette.sand, radius: 9 });
    BARS.forEach((height, i) => {
      const grown = settle(seconds, DATABASE + 0.7 + i * 0.08, DATABASE + 1.5 + i * 0.08);
      if (grown <= 0) return;
      const look = i === BARS.length - 1 ? { metal: 0.3 } : { color: i % 2 ? palette.cream : palette.stone };
      kit.stand(-46 + i * 28, 20, 15, 17, Math.max(4, height * grown), 13, { radius: 4, ...look }, screen);
    });
    dock(DATABASE + 0.5, 126, 20, 34, 24, 14, { radius: 8, ...(live > 0.5 ? { color: palette.green } : { metal: 0.3 }) });

    if (live > 0 && live < 1) kit.glow([22, 110, 20], 330, 0.34 * Math.sin(Math.PI * live));
    for (let i = 0; i < 4; i++) {
      const arrived = glide(seconds, LIVE + 0.6 + i * 0.16, LIVE + 1.5 + i * 0.16);
      if (arrived <= 0) continue;
      const step = Math.abs(Math.sin(arrived * Math.PI * 3)) * 9 * (1 - arrived);
      kit.person(74 + i * 37 + (1 - arrived) * 120, 9 + step, 72, 1.02, { fade: 1 - clamp(arrived * 3) });
    }

    const current = Math.max(0, STEPS.findLastIndex(({ at }) => seconds > at));
    const from = STEPS[current]?.at ?? 0;
    const sign = current ? flip(seconds, from, from + 0.55) : { isTurned: true, angle: 0 };
    const name = STEPS[sign.isTurned ? current : current - 1]?.name ?? "requirements";
    kit.stand(
      0, -23, 0, 176, 46, 10,
      { radius: 12, bevel: 2.2, face: spots[name], fade: 1 - clamp(settle(seconds, 0.5, 1.2) * 2) },
      { at: [-80, 36 + Math.sin(seconds * 1.1) * 1.4, 86], turn: combine(turned("y", 0.2), turned("x", sign.angle)) },
    );
  },
};
