import type { DifferentialKey, ExperienceKey, ForYouKey } from "@/lib/types";

export type FigureName = "resilience" | "layers" | "reply" | ExperienceKey | DifferentialKey | ForYouKey;

/** The size each figure is drawn for, in pixels. Apart from the 3D, because the page keeps the place before it arrives. */
export const frames: Record<FigureName, readonly [width: number, height: number]> = {
  resilience: [1040, 386],
  paytheory: [580, 400],
  sttart: [580, 410],
  freelancer: [580, 420],
  fcs: [580, 420],
  datacrazy: [580, 420],
  architecture: [290, 150],
  product: [290, 150],
  production: [290, 150],
  leadership: [290, 150],
  ai: [290, 150],
  layers: [560, 560],
  onboarding: [262, 125],
  runtime: [262, 124],
  business: [236, 125],
  ownership: [262, 125],
  reply: [520, 284],
};
