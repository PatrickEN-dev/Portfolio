import { describe, expect, it } from "vitest";
import { catalog } from "@/lib/figures/catalog";
import type { Figure } from "@/lib/figures/figure";
import { frames, type FigureName } from "@/lib/figures/frames";
import { FLOATS_PER_GLOW, FLOATS_PER_PIECE, MAX_GLOWS, MAX_PIECES, createKit } from "@/lib/figures/kit";
import type { Spot } from "@/lib/figures/sheet";
import { differentialKeys, experience, forYouKeys } from "@/lib/data";
import pt from "@/messages/pt.json";

const names = Object.keys(frames) as FigureName[];
const shapes = names.flatMap((name): [string, FigureName, Figure][] => {
  const figure = catalog[name];
  return [[name, name, figure], ...(figure.narrow ? [[`${name}, narrow`, name, figure.narrow] as [string, FigureName, Figure]] : [])];
});

/** Knows only what the figure prints, so that a wrong name fails here and not as a blank piece on the page. */
function spotsOf(figure: Figure, name: FigureName): Record<string, Spot> {
  const printed = Object.keys(figure.prints?.(pt.figures[name]) ?? {});
  return new Proxy<Record<string, Spot>>({}, {
    get(_, print) {
      expect(printed).toContain(print);
      return { box: [0, 0, 1, 1], paper: [1, 1, 1] };
    },
  });
}

it("there is a figure for each job, differential and scenario", () => {
  const needed = [...experience.map(({ key }) => key), ...differentialKeys, ...forYouKeys];
  expect(needed.filter((key) => !(key in catalog))).toEqual([]);
});

describe.each(shapes)("figure %s", (_, name, figure) => {
  it("holds for half a minute, whatever the second", () => {
    const kit = createKit();
    const spots = spotsOf(figure, name);
    const wires = figure.wires?.((path) => {
      expect(path.flat().every(Number.isFinite)).toBe(true);
      return { array: {}, buffers: [], steps: path.length - 1 };
    });
    for (let seconds = 0; seconds < 30; seconds += 0.05) {
      kit.start();
      figure.build(kit, seconds, { spots, wires });
      kit.finish(false);
      expect(kit.pieces.count).toBeLessThanOrEqual(MAX_PIECES);
      expect(kit.glows.count).toBeLessThanOrEqual(MAX_GLOWS);
      expect(kit.pieces.data.subarray(0, kit.pieces.count * FLOATS_PER_PIECE).every(Number.isFinite)).toBe(true);
      expect(kit.glows.data.subarray(0, kit.glows.count * FLOATS_PER_GLOW).every(Number.isFinite)).toBe(true);
    }
  });

  it("is not blank where it rests", () => {
    expect(figure.pose).toBeGreaterThan(figure.waitsAt ?? 0);
    const kit = createKit();
    const wires = figure.wires?.((path) => ({ array: {}, buffers: [], steps: path.length - 1 }));
    kit.start();
    figure.build(kit, figure.pose, { spots: spotsOf(figure, name), wires });
    // The first piece is the floor.
    expect(kit.pieces.count).toBeGreaterThan(1);
  });
});
