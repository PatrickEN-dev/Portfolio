import type pt from "@/messages/pt.json";
import type { FigureName } from "./frames";
import type { Kit } from "./kit";
import type { Print, Spot } from "./sheet";
import type { Wire } from "./studio";
import type { Vector } from "./vectors";

export type FigureCopy<Name extends FigureName = FigureName> = (typeof pt)["figures"][Name];

export type View = {
  /** How far the camera goes around and above, in radians. */
  yaw: number;
  pitch: number;
  /** The point in the middle of the picture. */
  at: Vector;
};

export type MakeWire = (path: readonly Vector[], radius: number) => Wire;

export type Props<Wires = unknown> = {
  /** Where each print is on the sheet. */
  spots: Readonly<Record<string, Spot>>;
  wires: Wires;
};

/** One unit is one pixel of its frame, y goes up and z comes to the visitor. */
export type Figure<Name extends FigureName = FigureName, Wires = unknown> = {
  frame: readonly [width: number, height: number];
  view: View;
  /** The second that shows the story told: the figure plays up to it once and rests there. */
  pose: number;
  /** How far from the middle the lamp casts shadows. */
  reach: number;
  /** Stands on a surface that is dark in both themes. */
  isAlwaysDark?: boolean;
  prints?(copy: FigureCopy<Name>): Record<string, Print>;
  wires?(make: MakeWire): Wires;
  /** A pure function of time: it puts pieces and keeps nothing. */
  build(kit: Kit, seconds: number, props: Props<Wires>): void;
};
