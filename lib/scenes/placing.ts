/**
 * Every shape of the scenes is one solid: a prism with rounded corners that can taper and lean towards its top. Square
 * corners make a box, full corners a cylinder, and a taper of 0 a roof, a cone or the flap of an envelope.
 *
 * Units are CSS pixels: x to the right, y up, z towards the reader.
 */
export const MAX_SOLIDS = 1500;

export const FLOATS_PER_SOLID = 16;

export type Axis = "x" | "y" | "z";

export type Shape = {
  round?: number;
  taperX?: number;
  taperZ?: number;
  /** How far the top moves along x. */
  lean?: number;
  /** From 0, the colour of the wall, to 1, the accent of the area. */
  accent?: number;
};

type Spot = {
  x: number;
  y: number;
  z: number;
  scale: number;
  qx: number;
  qy: number;
  qz: number;
  qw: number;
  previous: Spot | null;
  next: Spot | null;
};

const newSpot = (previous: Spot | null): Spot => ({
  x: 0, y: 0, z: 0, scale: 1, qx: 0, qy: 0, qz: 0, qw: 1, previous, next: null,
});

const first = newSpot(null);
const standing = () => 1;
const PLAIN: Shape = {};
const point = { x: 0, y: 0, z: 0 };

export const solids = new Float32Array(MAX_SOLIDS * FLOATS_PER_SOLID);

let count = 0;
let here = first;
let riseAt: (x: number) => number = standing;

/** Starts a picture. riseAt(x) says how far the solids stand up: 0 is flat in the wall, 1 is their full height. */
export function origin(x: number, y: number, z: number, rise: (x: number) => number = standing) {
  here = first;
  Object.assign(here, { x, y, z, scale: 1, qx: 0, qy: 0, qz: 0, qw: 1 });
  riseAt = rise;
}

/** Remembers the current place until back(). The spots are used again, so no picture leaves garbage behind. */
export function save() {
  const { x, y, z, scale, qx, qy, qz, qw } = here;
  here = here.next ??= newSpot(here);
  here.x = x;
  here.y = y;
  here.z = z;
  here.scale = scale;
  here.qx = qx;
  here.qy = qy;
  here.qz = qz;
  here.qw = qw;
}

export function back() {
  here = here.previous ?? first;
}

function locate(x: number, y: number, z: number) {
  const { qx, qy, qz, qw, scale } = here;
  const tx = 2 * (qy * z - qz * y);
  const ty = 2 * (qz * x - qx * z);
  const tz = 2 * (qx * y - qy * x);
  point.x = here.x + scale * (x + qw * tx + qy * tz - qz * ty);
  point.y = here.y + scale * (y + qw * ty + qz * tx - qx * tz);
  point.z = here.z + scale * (z + qw * tz + qx * ty - qy * tx);
}

export function move(x: number, y: number, z: number) {
  locate(x, y, z);
  here.x = point.x;
  here.y = point.y;
  here.z = point.z;
}

export function turn(axis: Axis, angle: number) {
  const s = Math.sin(angle / 2);
  const c = Math.cos(angle / 2);
  const { qx, qy, qz, qw } = here;
  if (axis === "x") {
    here.qx = qx * c + qw * s;
    here.qy = qy * c + qz * s;
    here.qz = qz * c - qy * s;
    here.qw = qw * c - qx * s;
  } else if (axis === "y") {
    here.qy = qy * c + qw * s;
    here.qz = qz * c + qx * s;
    here.qx = qx * c - qz * s;
    here.qw = qw * c - qy * s;
  } else {
    here.qz = qz * c + qw * s;
    here.qx = qx * c + qy * s;
    here.qy = qy * c - qx * s;
    here.qw = qw * c - qz * s;
  }
}

export function zoom(factor: number) {
  here.scale *= factor;
}

/**
 * Puts one solid. (x, y, z) is the centre of its base and (w, h, d) its size.
 * A tone of 1 is exactly the wall, above it is lighter, and a negative one throws no shadow.
 */
export function solid(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  tone: number,
  { round = 0, taperX = 1, taperZ = 1, lean = 0, accent = 0 }: Shape = PLAIN,
) {
  if (count >= MAX_SOLIDS) return;
  locate(x, y, z);
  const { scale, qx, qy, qz, qw } = here;
  const flip = qw < 0 ? -1 : 1;
  const at = count++ * FLOATS_PER_SOLID;
  solids[at] = point.x;
  solids[at + 1] = point.y;
  solids[at + 2] = point.z;
  solids[at + 3] = riseAt(point.x);
  solids[at + 4] = qx * flip;
  solids[at + 5] = qy * flip;
  solids[at + 6] = qz * flip;
  solids[at + 7] = lean * scale;
  solids[at + 8] = w * scale;
  solids[at + 9] = h * scale;
  solids[at + 10] = d * scale;
  solids[at + 11] = Math.min(round, w / 2, d / 2) * scale;
  solids[at + 12] = taperX;
  solids[at + 13] = taperZ;
  solids[at + 14] = tone;
  solids[at + 15] = accent;
}

/** Adds the table under everything as the last solid, so what stands on it is painted first, and ends the picture. */
export function finish(width: number, height: number, tiltSine: number): number {
  count = Math.min(count, MAX_SOLIDS - 1);
  origin(width / 2, -2, height / 2 / tiltSine);
  solid(0, 0, 0, width + 900, 2, (height + 900) / tiltSine, 1);
  const total = count;
  count = 0;
  return total;
}
