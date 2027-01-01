import { clamp } from "@/lib/scenes/math";
import { palette, type Rgb } from "./palette";
import type { Spot } from "./sheet";
import type { Wire } from "./studio";
import { NO_TURN, combine, rotate, turned, type Turn, type Vector } from "./vectors";

export const FLOATS_PER_PIECE = 24;
export const FLOATS_PER_GLOW = 8;
export const MAX_PIECES = 256;
export const MAX_GLOWS = 64;
const MAX_HIGH_PIECES = 16;

/** The shader knows the materials by these numbers. */
const MATTE = 0;
const PRINTED = 1;
const METAL = 2;
const LIGHT = 3;
const FLOOR = 4;
const LIVE_METAL = 5;

export type Look = {
  /** Without one it takes the colour of its print, of copper if it is metal, or cream. */
  color?: Rgb;
  /** Makes it metal, from a mirror at 0 to dull at 1. */
  metal?: number;
  /** Makes it a lamp. */
  glow?: number;
  /** Warms up a matte piece, from 0 to 1. */
  lit?: number;
  /** What is printed on its front. */
  face?: Spot;
  radius?: number;
  bevel?: number;
  /** From solid at 0 to gone at 1. */
  fade?: number;
  yaw?: number;
  tip?: number;
  /** Around its own middle. */
  scale?: number;
  /** A plate high up casts no shadow on the floor, where it would look like a stain. */
  isHigh?: boolean;
};

export type WireLook = {
  color?: Rgb;
  roughness?: number;
  /** Light that runs through it. */
  energy?: number;
  /** How much of it is there, from its start. */
  to?: number;
  fade?: number;
  hasShadow?: boolean;
};

/** Pieces that move, turn and grow together. */
export type Group = { at: Vector; turn?: Turn; scale?: number };

export type HungWire = { wire: Wire; material: number[]; paint: number[]; to: number; hasShadow: boolean };

export type Kit = ReturnType<typeof createKit>;

const WORLD: Group = { at: [0, 0, 0] };
const LYING = turned("x", -Math.PI / 2);
const LAMP_COLOR: Rgb = [1, 0.62, 0.3];
const GLOW_COLOR: Rgb = [1, 0.56, 0.24];
const NO_FACE = [0, 0, 0, 0];
const FLOOR_SIZE = 1800;

const roll = (most: number, floats: number) => ({ data: new Float32Array(most * floats), count: 0 });

function yawed(yaw: number | undefined, turn: Turn | null): Turn | null {
  if (!yaw) return turn;
  return turn ? combine(turned("y", yaw), turn) : turned("y", yaw);
}

/** The pieces a figure is made of. Piece 0 is always the floor. */
export function createKit() {
  const pieces = roll(MAX_PIECES, FLOATS_PER_PIECE);
  const high = roll(MAX_HIGH_PIECES, FLOATS_PER_PIECE);
  const glows = roll(MAX_GLOWS, FLOATS_PER_GLOW);
  const wires: HungWire[] = [];
  const casters = { count: 0 };

  function put(into: typeof pieces, at: number, group: Group, place: Vector, turn: Turn | null, size: Vector, look: Look, material: number) {
    const scale = group.scale ?? 1;
    const around = group.turn ?? NO_TURN;
    const [x, y, z] = rotate(around, [place[0] * scale, place[1] * scale, place[2] * scale]);
    const [width, height, depth] = size;
    const color = look.color ?? look.face?.paper ?? (material === METAL ? palette.copper : palette.cream);
    into.data.set(
      [
        group.at[0] + x, group.at[1] + y, group.at[2] + z, scale * (look.scale ?? 1),
        ...(turn ? combine(around, turn) : around),
        width / 2, height / 2, depth / 2, Math.min(look.radius ?? 3, width / 2, height / 2),
        look.bevel ?? 1.4, material, look.glow ?? look.lit ?? 0, clamp(look.fade ?? 0),
        ...(material === LIGHT ? LAMP_COLOR : color), look.metal ?? 0.5,
        ...(look.face?.box ?? NO_FACE),
      ],
      at * FLOATS_PER_PIECE,
    );
  }

  /** The place is its middle, and its front is the side of +z. */
  function piece(group: Group, place: Vector, turn: Turn | null, width: number, height: number, depth: number, look: Look = {}) {
    const into = look.isHigh ? high : pieces;
    const material = look.face ? PRINTED : look.metal !== undefined ? METAL : look.glow !== undefined ? LIGHT : MATTE;
    put(into, into.count++, group, place, turn, [width, height, depth], look, material);
  }

  /** A plate on its edge. y is where it stands. */
  function stand(x: number, y: number, z: number, width: number, height: number, depth: number, look: Look = {}, group = WORLD) {
    piece(group, [x, y + height / 2, z], yawed(look.yaw, look.tip ? turned("x", look.tip) : null), width, height, depth, look);
  }

  /** A plate on its back. y is where it lies. */
  function lay(x: number, y: number, z: number, width: number, depth: number, height: number, look: Look = {}, group = WORLD) {
    piece(group, [x, y + height / 2, z], yawed(look.yaw, LYING), width, depth, height, look);
  }

  function disc(x: number, y: number, z: number, radius: number, height: number, look: Look = {}, group = WORLD) {
    piece(group, [x, y + height / 2, z], LYING, radius * 2, radius * 2, height, { ...look, radius });
  }

  function ball(x: number, y: number, z: number, radius: number, look: Look = {}, group = WORLD) {
    piece(group, [x, y, z], null, radius * 2, radius * 2, radius * 2, { ...look, radius, bevel: radius });
  }

  /** A round plate on its edge. Its place is its middle. */
  function badge(at: Vector, diameter: number, look: Look) {
    piece(WORLD, at, yawed(look.yaw, null), diameter, diameter, 7, { radius: diameter / 2, bevel: 1.6, ...look });
  }

  /** Head and shoulders, like the user icon of any system. */
  function person(x: number, y: number, z: number, scale: number, look: Look = {}) {
    const shoulders = { yaw: 0.34, ...look };
    stand(x, y, z, 29 * scale, 20 * scale, 15 * scale, { radius: 9.9 * scale, bevel: 4.6 * scale, ...shoulders });
    lay(x, y, z, 29 * scale, 15 * scale, 10.4 * scale, { radius: 4.6 * scale, bevel: 0.8 * scale, ...shoulders });
    ball(x, y + 28.6 * scale, z, 8 * scale, look);
  }

  /** It is drawn a little in front of its place, or the pieces around would cut it. isBehind keeps it where it is. */
  function glow([x, y, z]: Vector, size: number, power: number, { isBehind = false } = {}) {
    if (power > 0.01) glows.data.set([x, y, z, isBehind ? -size : size, ...GLOW_COLOR, power], glows.count++ * FLOATS_PER_GLOW);
  }

  function hang(wire: Wire, { color = palette.copper, roughness = 0.26, energy = 0, to = 1, fade = 0, hasShadow = true }: WireLook = {}) {
    wires.push({ wire, material: [0, energy ? LIVE_METAL : METAL, energy, fade], paint: [...color, roughness], to, hasShadow });
  }

  function start() {
    pieces.count = 1;
    high.count = glows.count = wires.length = 0;
  }

  /** The floor only shows shadows: brown by day, black by night. */
  function finish(isDark: boolean) {
    casters.count = pieces.count - 1;
    pieces.data.set(high.data.subarray(0, high.count * FLOATS_PER_PIECE), pieces.count * FLOATS_PER_PIECE);
    pieces.count += high.count;
    const shade: Look = { radius: 1, bevel: 0.1, color: isDark ? [0, 0, 0] : [0.17, 0.115, 0.07], metal: isDark ? 0.6 : 0.4 };
    put(pieces, 0, WORLD, [0, -0.5, 0], LYING, [FLOOR_SIZE, FLOOR_SIZE, 1], shade, FLOOR);
  }

  return { pieces, glows, wires, casters, start, finish, piece, stand, lay, disc, ball, badge, person, glow, hang };
}
