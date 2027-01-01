import type { View } from "./figure";
import { dot, type Vector } from "./vectors";

export type Camera = { eye: Vector; matrix: number[] };

/** Far away with a long lens, so that one unit of the figure is one pixel of its frame wherever it stands. */
const DISTANCE = 2000;
const NEAR = DISTANCE - 1000;
const FAR = DISTANCE + 1400;

/** sway follows the mouse, from -1 to 1. */
export function aim({ yaw, pitch, at }: View, width: number, height: number, scale: number, sway: readonly [number, number]): Camera {
  const around = yaw + sway[0] * 0.07;
  const above = pitch - sway[1] * 0.04;
  const [sinA, cosA, sinB, cosB] = [Math.sin(around), Math.cos(around), Math.sin(above), Math.cos(above)];
  const right: Vector = [cosA, 0, -sinA];
  const up: Vector = [-sinA * sinB, cosB, -cosA * sinB];
  const back: Vector = [sinA * cosB, sinB, cosA * cosB];
  const eye: Vector = [at[0] + back[0] * DISTANCE, at[1] + back[1] * DISTANCE, at[2] + back[2] * DISTANCE];
  const x = (2 * DISTANCE * scale) / width;
  const y = (2 * DISTANCE * scale) / height;
  const a = (FAR + NEAR) / (NEAR - FAR);
  const b = (2 * FAR * NEAR) / (NEAR - FAR);
  const column = (i: 0 | 1 | 2) => [x * right[i], y * up[i], a * back[i], -back[i]];
  return {
    eye,
    matrix: [...column(0), ...column(1), ...column(2), -x * dot(right, eye), -y * dot(up, eye), -a * dot(back, eye) + b, dot(back, eye)],
  };
}
