import { TAU } from "@/lib/scenes/math";
import { cross, dot, unit, type Vector } from "./vectors";

export type Mesh = { points: Float32Array; order: Uint16Array };

const FACETS_PER_CORNER = 9;
const FACETS_PER_BEVEL = 4;
export const WIRE_SIDES = 10;

/**
 * A plate with round corners and a soft edge: for each point the corner it belongs to, the direction it grows in and how
 * far the edge has turned. The vertex shader gives it the size of each piece, so a plate, a coin and a ball are the same mesh.
 */
export function plateMesh(): Mesh {
  const outline: number[][] = [];
  [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([x = 0, y = 0], corner) => {
    for (let i = 0; i <= FACETS_PER_CORNER; i++) {
      const angle = ((corner + i / FACETS_PER_CORNER) * Math.PI) / 2;
      outline.push([x, y, Math.cos(angle), Math.sin(angle)]);
    }
  });
  const edges = [-1, 1].flatMap((side) =>
    Array.from({ length: FACETS_PER_BEVEL + 1 }, (_, i) => {
      const angle = ((side < 0 ? i / FACETS_PER_BEVEL - 1 : i / FACETS_PER_BEVEL) * Math.PI) / 2;
      return [Math.cos(angle), Math.sin(angle), side, 1];
    }),
  );
  const points = edges.flatMap((edge) => outline.flatMap((spot) => [...spot, ...edge]));
  const around = outline.length;
  const back = edges.length * around;
  const front = back + 1;
  points.push(0, 0, 0, 0, 0, -1, -1, 0);
  points.push(0, 0, 0, 0, 0, 1, 1, 0);

  const order: number[] = [];
  for (let i = 0; i < around; i++) {
    const next = (i + 1) % around;
    for (let row = 0; row < edges.length - 1; row++) {
      const low = row * around;
      const high = low + around;
      order.push(low + i, low + next, high + next, low + i, high + next, high + i);
    }
    order.push(back, next, i, front, back - around + i, back - around + next);
  }
  return { points: new Float32Array(points), order: new Uint16Array(order) };
}

/** A round wire along a path. Each point also knows how far along it is, so that light can run through it. */
export function wireMesh(path: readonly Vector[], radius: number): Mesh {
  const points: number[] = [];
  const order: number[] = [];
  let travelled = 0;
  let side: Vector | undefined;
  path.forEach((point, i) => {
    const before = path[Math.max(i - 1, 0)] ?? point;
    const after = path[Math.min(i + 1, path.length - 1)] ?? point;
    const ahead = unit([after[0] - before[0], after[1] - before[1], after[2] - before[2]]);
    if (i) travelled += Math.hypot(point[0] - before[0], point[1] - before[1], point[2] - before[2]);
    // Each ring starts from the one before it. Measured from a fixed axis instead, the wire twists where it stands upright.
    if (side) {
      const lean = dot(side, ahead);
      side = unit([side[0] - ahead[0] * lean, side[1] - ahead[1] * lean, side[2] - ahead[2] * lean]);
    } else {
      side = unit(cross(Math.abs(ahead[1]) > 0.94 ? [1, 0, 0] : [0, 1, 0], ahead));
    }
    const up = cross(ahead, side);
    for (let n = 0; n <= WIRE_SIDES; n++) {
      const cos = Math.cos((n / WIRE_SIDES) * TAU);
      const sin = Math.sin((n / WIRE_SIDES) * TAU);
      const out: Vector = [side[0] * cos + up[0] * sin, side[1] * cos + up[1] * sin, side[2] * cos + up[2] * sin];
      points.push(point[0] + out[0] * radius, point[1] + out[1] * radius, point[2] + out[2] * radius, ...out, travelled);
    }
    if (!i) return;
    for (let n = 0; n < WIRE_SIDES; n++) {
      const from = (i - 1) * (WIRE_SIDES + 1) + n;
      const to = from + WIRE_SIDES + 1;
      order.push(from, to, to + 1, from, to + 1, from + 1);
    }
  });
  return { points: new Float32Array(points), order: new Uint16Array(order) };
}

/** A soft path through the points. */
export function curve(points: readonly Vector[], steps: number): Vector[] {
  const last = points.length - 1;
  const at = (i: number): Vector => points[Math.min(last, Math.max(0, i))] ?? [0, 0, 0];
  const path: Vector[] = [];
  for (let i = 0; i < last; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let n = 0; n < steps; n++) {
      const t = n / steps;
      const blend = (k: 0 | 1 | 2) =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * t +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
          (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      path.push([blend(0), blend(1), blend(2)]);
    }
  }
  path.push(at(last));
  return path;
}
