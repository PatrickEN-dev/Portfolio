import { clamp, mix } from "@/lib/scenes/math";
import type { Figure } from "../figure";
import { frames } from "../frames";
import type { Kit } from "../kit";
import { ink, palette } from "../palette";
import { write, type Print } from "../sheet";
import type { Wire } from "../studio";
import { glide, settle } from "../timing";

/** A whole system in layers. The back-end is the thickest one, and a request goes down to the data and comes back. */
const WIDTH = 300;
const DEPTH = 190;
const LAYERS = [
  { name: "cloud", y: 0, height: 27 },
  { name: "data", y: 78, height: 27 },
  { name: "backend", y: 172, height: 62 },
  { name: "frontend", y: 288, height: 27 },
] as const;
type LayerName = (typeof LAYERS)[number]["name"];
const PIN = { x: WIDTH / 2 - 20, z: DEPTH / 2 - 20 };
const REQUESTS_FROM = 2.6;
const REQUEST_SECONDS = 4.2;

const edge = (text: string, height: number, isMain: boolean): Print => ({
  width: 256,
  height,
  paper: isMain ? palette.wood : palette.cream,
  draw: (pen) =>
    write(pen, text, 4, height / 2 + (isMain ? 11 : 6.2), isMain ? 32 : 18, isMain ? ink.white : ink.black, {
      weight: 620,
      tracking: -0.025,
      max: 246,
    }),
});

/** What stands on each layer. heat is 1 while the request goes through it. */
const tops: Record<LayerName, (kit: Kit, y: number, heat: number, fade: number, seconds: number) => void> = {
  cloud(kit, y, _heat, fade) {
    [-96, -32, 32, 96].forEach((x, i) => {
      kit.lay(x, y, 0, 46, 104, i % 2 ? 23 : 15, { radius: 8, bevel: 1.6, color: i % 2 ? palette.sand : palette.stone, fade });
    });
  },
  data(kit, y, _heat, fade) {
    for (const x of [-84, 0, 84]) {
      for (let i = 0; i < 3; i++) kit.disc(x, y + i * 9.5, 40, 31, 8, { bevel: 2, fade, ...(x ? {} : { metal: 0.28 }) });
    }
  },
  backend(kit, y, heat, fade, seconds) {
    for (let i = 0; i < 8; i++) {
      const height = 9 + 8 * heat * (0.5 + 0.5 * Math.sin(seconds * 7 + i));
      const color = (i * 5) % 3 ? palette.cream : palette.coal;
      kit.lay(-102 + (i % 4) * 68, y, i < 4 ? -36 : 36, 54, 54, height, { radius: 10, bevel: 1.6, color, fade });
    }
  },
  frontend(kit, y, heat, fade) {
    const panel = { radius: 9, bevel: 1.6, color: palette.sand, fade };
    kit.lay(-62, y, 0, 120, 132, 5, panel);
    kit.lay(54, y, 38, 84, 54, 5, panel);
    kit.lay(54, y, -34, 84, 62, 7 + heat * 5, { ...panel, color: palette.copper, metal: 0.3 });
    const part = { radius: 6, bevel: 1.6, fade };
    kit.lay(-62, y + 5, -40, 96, 24, 3, { ...part, color: palette.coal });
    kit.lay(-84, y + 5, 18, 50, 56, 3, part);
    kit.lay(-34, y + 5, 18, 40, 56, 3, part);
  },
};

export const layers: Figure<"layers", { pins: Wire[] }> = {
  frame: frames.layers,
  view: { yaw: 0.5, pitch: 0.44, at: [0, 146, 0] },
  pose: 6.2,
  reach: 420,

  prints: (copy) => Object.fromEntries(LAYERS.map(({ name, height }) => [name, edge(copy[name], height - 5, name === "backend")])),

  wires: (make) => ({
    pins: [-1, 1].flatMap((x) => [-1, 1].map((z) => make([[x * PIN.x, 6, z * PIN.z], [x * PIN.x, 306, z * PIN.z]], 3))),
  }),

  build(kit, seconds, { spots, wires }) {
    for (const pin of wires.pins) kit.hang(pin, { to: clamp((seconds - 0.5) / 1.2) });

    const isAsking = seconds > REQUESTS_FROM;
    const lap = ((seconds - REQUESTS_FROM) % REQUEST_SECONDS) / REQUEST_SECONDS;
    const requestY = mix(300, 62, glide(1 - Math.abs(lap * 2 - 1), 0, 1));
    LAYERS.forEach(({ name, y, height }, i) => {
      const isMain = name === "backend";
      const placed = settle(seconds, i * 0.22, 0.9 + i * 0.22);
      const bottom = y + (1 - placed) * 84;
      const fade = 1 - clamp(placed * 1.8);
      const heat = isAsking ? clamp(1 - Math.abs(requestY - (y + height / 2)) / 44) : 0;
      const color = isMain ? palette.wood : palette.cream;
      kit.lay(0, bottom, 0, WIDTH, DEPTH, height, { radius: 22, bevel: isMain ? 4 : 3, color, fade });
      kit.stand(0, bottom + 2.5, DEPTH / 2 - 0.87, 256, height - 5, 1.8, { radius: 1, bevel: 0, face: spots[name], fade });
      tops[name](kit, bottom + height, heat, fade, seconds);
      if (heat > 0.05) kit.glow([PIN.x, y + height / 2, PIN.z + 10], 110, heat * 0.3);
    });
    if (!isAsking) return;
    kit.ball(PIN.x, requestY, PIN.z, 7.5, { glow: 1.1 });
    kit.glow([PIN.x, requestY, PIN.z + 6], 64, 0.95);
  },
};
