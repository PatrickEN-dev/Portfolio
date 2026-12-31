import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { projects } from "@/lib/data";
import { scenes } from "@/lib/scenes/catalog";
import { FLOATS_PER_SOLID, MAX_SOLIDS, finish, origin, solids } from "@/lib/scenes/placing";
import type { Place } from "@/lib/scenes/scene";

const depth = (pixels: number) => pixels / 0.7;

const DESKTOP: Place = {
  width: 1440, top: -480, bottom: 480, over: -250, under: 250, stacked: false, size: 1, depth,
  window: { left: 80, right: 800, top: -250, bottom: 250 },
  text: { left: 850, right: 1360, top: -200, bottom: 200 },
};
const PHONE: Place = {
  width: 390, top: -460, bottom: 460, over: -340, under: 340, stacked: true, size: 0.56, depth,
  window: { left: 24, right: 366, top: -340, bottom: -80 },
  text: { left: 24, right: 366, top: -56, bottom: 340 },
};

const areas = readFileSync("app/areas.css", "utf8");

describe.each(projects.map(({ slug }) => slug))("area of %s", (slug) => {
  it("has its colours in both themes", () => {
    for (const rule of [`[data-wall="${slug}"]`, `.dark[data-wall="${slug}"]`, `[data-area="${slug}"] .area`, `.dark[data-area="${slug}"] .area`]) {
      expect(areas).toContain(`\n${rule} {`);
    }
  });

  it.each([["desktop", DESKTOP], ["phone", PHONE]] as const)("has a scene that holds for a minute on a %s", (_, place) => {
    const scene = scenes[slug];
    expect(scene).toBeDefined();
    for (let seconds = 0; seconds < 60; seconds += 0.25) {
      origin(0, 0, 500);
      scene?.build(seconds, place);
      const total = finish(place.width, 900, 0.7);
      expect(total).toBeGreaterThan(1);
      expect(total).toBeLessThan(MAX_SOLIDS);
      expect(solids.subarray(0, total * FLOATS_PER_SOLID).every(Number.isFinite)).toBe(true);
    }
  });
});
