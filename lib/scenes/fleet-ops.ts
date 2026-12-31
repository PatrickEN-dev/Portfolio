import { mix, modulo } from "./math";
import { back, move, save, solid, turn, zoom } from "./placing";
import type { Place, Scene } from "./scene";

const LANE = 27;
const ROUND = 99;

/** In from the far right, once around behind the window, and out to the near right. A distance of 0 is the left end. */
function layRoad({ stacked, depth, over, top, bottom, text, window, size }: Place) {
  const slope = stacked ? 0.15 : 0.26;
  const sin = Math.sin(slope);
  const cos = Math.cos(slope);
  const far = depth(stacked ? mix(over, top, 0.42) : mix(text.top, top, 0.27));
  const clearOfText = text.bottom + 110 * size;
  const near = depth(stacked ? mix(text.bottom, bottom, 0.55) : Math.max(mix(text.bottom, bottom, 0.4), clearOfText));
  const half = (near - far) / 2;
  const middle = (near + far) / 2;
  const end = Math.PI / 2 - slope;
  // On a phone the bend stays off the screen, so nothing passes behind the text.
  const radius = stacked
    ? (half * cos - (text.left + 40) * sin) / (cos * cos)
    : (half * cos + (window.left - 42 - text.left) * sin) / (1 - sin);
  const centre = stacked ? radius * sin - 40 : radius + window.left - 42;

  const at = (distance: number, side: number) => {
    const angle = Math.min(Math.abs(distance) / radius, end);
    const rest = Math.max(0, Math.abs(distance) - end * radius);
    const up = distance < 0 ? -1 : 1;
    const hx = Math.sin(angle);
    const hz = Math.cos(angle);
    const reach = radius + side;
    return { x: centre - reach * hz + hx * rest, z: middle + up * (reach * hx + hz * rest), yaw: Math.atan2(-hz, hx * up) };
  };
  return { radius, end, at };
}

function wheel(x: number, z: number, radius: number) {
  save();
  move(x, radius, z);
  turn("x", Math.PI / 2);
  solid(0, -0.21, 0, radius * 2, 0.42, radius * 2, 0.62, { round: radius });
  solid(0, -0.26, 0, radius * 1.1, 0.52, radius * 1.1, 1.5, { round: radius });
  back();
}

function wheels(radius: number, ...axles: number[]) {
  for (const x of axles) for (const side of [1.05, -1.05]) wheel(x, side, radius);
}

/** The truck somebody is looking for: a map pin cut out of card, turned to the reader. */
function pin(y: number, yaw: number) {
  save();
  move(0, y, 0);
  turn("y", -yaw);
  turn("x", -0.4);
  solid(0, 0, 0, 0.05, 1.62, 0.5, 1, { taperX: 35, accent: 1 });
  move(0, 2.1, 0);
  turn("x", Math.PI / 2);
  solid(0, -0.25, 0, 2, 0.5, 2, 1, { round: ROUND, accent: 1 });
  solid(0, 0.25, 0, 0.8, 0.03, 0.8, 1, { round: ROUND });
  back();
}

/** In metres, from the front of the cab backwards. near is the side that the reader sees. */
function tractor(near: number, tone: number) {
  wheels(0.52, -1.4, -4.4, -5.75);
  solid(-3.4, 0.7, 0, 6, 0.35, 1.1, 0.8);
  solid(-1.2, 0.42, 0, 2.4, 0.62, 2.5, tone * 0.8, { round: 0.12 });
  solid(-1.2, 1.04, 0, 2.35, 2.05, 2.5, tone, { round: 0.18 });
  solid(-1.35, 3.09, 0, 2.05, 0.95, 2.4, tone, { round: 0.18, taperX: 0.5, taperZ: 0.8, lean: -0.45 });
  solid(-0.03, 1.95, 0, 0.12, 0.85, 2.15, 0.55, { round: 0.05 });
  solid(-0.8, 1.9, near * 1.24, 0.95, 0.8, 0.08, 0.55);
  solid(-0.02, 1.15, 0, 0.1, 0.5, 1.7, tone * 0.7);
  solid(-3.1, 0.45, near * 0.95, 1.2, 0.62, 0.6, tone * 0.9, { round: 0.2 });
  solid(-0.12, 1.85, near * 1.42, 0.12, 0.75, 0.24, tone);
}

const TRAILERS = ["container", "tank", "grain", "box"] as const;

function trailer(kind: (typeof TRAILERS)[number], near: number, tone: number) {
  wheels(0.5, -8.7, -10, -11.3);
  solid(-5.6, 0.95, 0, 13.4, 0.3, 2.3, 0.75);
  solid(-5.2, 0.45, near * 1.15, 4.6, 0.45, 0.08, tone * 0.85);
  if (kind === "tank") {
    save();
    move(-12.3, 2.6, 0);
    turn("z", -Math.PI / 2);
    solid(0, 0, 0, 2.7, 13.5, 2.55, tone, { round: 1.3 });
    back();
    for (const x of [-9, -5.5, -2]) solid(x, 3.9, 0, 0.9, 0.28, 0.9, tone * 1.05, { round: 0.45 });
  } else if (kind === "grain") {
    solid(-5.55, 1.25, 0, 13.6, 1.9, 2.55, tone, { taperX: 1.01, taperZ: 1.04 });
    for (let i = 0; i < 9; i++) solid(-11.9 + i * 1.59, 1.25, near * 1.28, 0.14, 1.9, 0.12, tone * 1.15);
    solid(-5.55, 3.15, 0, 13.2, 0.75, 2.3, tone * 0.85, { taperX: 0.9, taperZ: 0.15 });
  } else {
    solid(-5.55, 1.25, 0, 13.7, 2.8, 2.6, tone, { round: 0.06 });
    if (kind === "box") solid(-5.55, 2.1, near * 1.3, 13.72, 0.34, 0.05, tone * 0.72);
    else for (let i = 0; i < 12; i++) solid(-11.9 + i * 1.155, 1.35, near * 1.3, 0.1, 2.6, 0.07, tone * 1.12);
  }
}

export const fleetOps: Scene = {
  tilt: 0.64,
  pose: 2,
  build(seconds, place) {
    const { size, width } = place;
    const road = layRoad(place);
    const straight = road.end * road.radius;
    const breadth = 112 * size;
    const reach = width * 1.3;

    for (const up of [-1, 1]) {
      const { x, z, yaw } = road.at(up * (straight + reach / 2), 0);
      save();
      move(x, 0, z);
      turn("y", yaw);
      solid(0, 0, 0, reach, 2.4, breadth, 1.12);
      for (const side of [-1, 1]) solid(0, 2.4, side * breadth * 0.45, reach, 0.5, 1.6 * size, 1.7);
      back();
    }

    const slices = 22;
    const step = (2 * road.end) / slices;
    const outer = road.radius + breadth / 2;
    for (let i = 0; i < slices; i++) {
      const { x, z, yaw } = road.at((-road.end + step * (i + 0.5)) * road.radius, breadth / 2);
      save();
      move(x, 0, z);
      turn("y", yaw);
      turn("x", -Math.PI / 2);
      solid(0, 0, 1.2, 2 * outer * Math.tan(step / 2) + 0.6, breadth, 2.4, 1.12, { taperX: (road.radius - breadth / 2) / outer });
      back();
    }

    const dash = 44 * size;
    const dashes = Math.ceil((straight + width + 60) / dash);
    for (let i = -dashes; i <= dashes; i++) {
      const { x, z, yaw } = road.at(i * dash, 0);
      if (x < -40 || x > width + 40) continue;
      save();
      move(x, 2.4, z);
      turn("y", yaw);
      solid(0, 0, 0, dash * 0.42, 0.5, 2.6 * size, 1.8);
      back();
    }

    const metre = 17 * size;
    // On a phone the bend starts at the edge of the screen, and without this a truck would vanish before it is out.
    const wholeTruck = place.stacked ? 16 * metre + 60 : 0;
    for (const lane of [1, -1]) {
      const towardsReader = lane > 0;
      const gap = 640 * size * (towardsReader ? 1 : 2.2);
      const start = (towardsReader ? 330 : 120) * size;
      const trucks = Math.ceil((2 * (straight + width + wholeTruck)) / gap);
      const loop = trucks * gap;
      for (let i = 0; i < trucks; i++) {
        const distance = lane * (modulo(i * gap + seconds * 34 * size + start, loop) - loop / 2);
        const along = (metres: number) => road.at(distance - lane * metres * metre, lane * LANE * size);
        const front = along(0);
        const hitch = along(4.8);
        const tail = along(14.8);
        if (Math.min(front.x, tail.x) > width + 60 || Math.max(front.x, tail.x) < -110) continue;
        const kind = TRAILERS[modulo(i * 3 + (towardsReader ? 0 : 1), TRAILERS.length)] ?? "box";
        const park = (from: typeof front, to: typeof front, put: (near: number, yaw: number) => void) => {
          const yaw = Math.atan2(to.z - from.z, from.x - to.x);
          save();
          move(from.x, 2.4, from.z);
          turn("y", yaw);
          zoom(metre);
          put(Math.cos(yaw) > 0 ? 1 : -1, yaw);
          back();
        };
        park(front, hitch, (near) => tractor(near, 1.9));
        park(hitch, tail, (near, yaw) => {
          trailer(kind, near, 1.7);
          if (!towardsReader || i !== 2) return;
          move(-5.5, 0, 0);
          pin(4.7 + 0.25 * Math.sin(seconds * 1.4), yaw);
        });
      }
    }
  },
};
