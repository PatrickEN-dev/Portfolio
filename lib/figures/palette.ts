export type Rgb = readonly [red: number, green: number, blue: number];

/** The tones of the page for the pieces, from 0 to 1. */
export const palette = {
  cream: [0.95, 0.915, 0.855],
  sand: [0.872, 0.812, 0.722],
  stone: [0.72, 0.655, 0.565],
  slate: [0.3, 0.26, 0.22],
  coal: [0.2, 0.168, 0.14],
  copper: [0.584, 0.254, 0.091],
  wood: [0.66, 0.44, 0.27],
  green: [0.247, 0.49, 0.306],
  alert: [0.851, 0.471, 0.227],
} as const satisfies Record<string, Rgb>;

/** What is printed on them. */
export const ink = {
  black: "#1a1611",
  brown: "#5d5146",
  tan: "#d9cdbb",
  ivory: "#f0e4d2",
  white: "#fff6ea",
  amber: "#f4a768",
  peach: "#f4c08a",
} as const;

export const css = (color: Rgb) => `rgb(${color.map((value) => Math.round(value * 255)).join(" ")})`;
