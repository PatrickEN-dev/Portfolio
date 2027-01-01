import { clamp } from "@/lib/scenes/math";

/** From 0 to 1 between two moments, slow at both ends. */
export function glide(seconds: number, from: number, to: number): number {
  const t = clamp((seconds - from) / (to - from));
  return t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
}

/** From 0 to 1 between two moments: arrives fast, goes a little past the place and settles. */
export function settle(seconds: number, from: number, to: number): number {
  const t = clamp((seconds - from) / (to - from));
  return t >= 1 ? 1 : 1 - Math.exp(-6.2 * t) * Math.cos(7.4 * t) * (1 - t);
}

/** Up and down once while t goes from 0 to 1. */
export const hop = (t: number, height: number) => Math.sin(Math.PI * clamp(t)) * height;

/** A plate turns around and ends with its front to the visitor. What it says changes while it is edge-on. */
export function flip(seconds: number, from: number, to: number): { isTurned: boolean; angle: number } {
  const t = glide(seconds, from, to);
  const isTurned = t > 0.5;
  return { isTurned, angle: Math.PI * (isTurned ? t - 1 : t) };
}
