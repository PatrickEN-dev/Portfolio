export const TAU = Math.PI * 2;

export const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));

export const mix = (from: number, to: number, t: number) => from + (to - from) * t;

export const ease = (value: number) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

export const modulo = (value: number, size: number) => ((value % size) + size) % size;

/** Repeatable: the same number always gives the same value, from 0 to 1. */
export const random = (seed: number) => modulo(Math.sin(seed * 127.1 + 11.7) * 43758.5453, 1);
