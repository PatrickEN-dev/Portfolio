import type { ExperienceKey } from "@/lib/types";

export type FigureName = "layers" | "reply" | ExperienceKey;

/** The size each figure is drawn for, in pixels. Apart from the 3D, because the page keeps the place before it arrives. */
export const frames: Record<FigureName, readonly [width: number, height: number]> = {
  paytheory: [580, 400],
  sttart: [580, 410],
  freelancer: [580, 420],
  fcs: [580, 420],
  datacrazy: [580, 420],
  layers: [560, 560],
  reply: [520, 284],
};
