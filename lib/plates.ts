/** The filmed scenes beside the texts. `loops`: the last frame meets the first. The others play once and rest at the end. */
export const plates = {
  viaduct: { loops: true, width: 1920, height: 820 },
  signals: { loops: false, width: 1680, height: 720 },
  points: { loops: false, width: 1040, height: 1200 },
  tracklaying: { loops: false, width: 1440, height: 780 },
  warmup: { loops: false, width: 1920, height: 720 },
  yard: { loops: false, width: 1680, height: 840 },
  turntable: { loops: false, width: 1280, height: 800 },
  buffers: { loops: false, width: 1280, height: 800 },
  clock: { loops: false, width: 1680, height: 860 },
  mail: { loops: true, width: 1920, height: 760 },
  gate: { loops: false, width: 1680, height: 760 },
  arch: { loops: false, width: 1920, height: 760 },
  levers: { loops: false, width: 1440, height: 900 },
} as const;

export type PlateName = keyof typeof plates;

/** The cross-section of the track, from the top down. `closed` is how far each layer sinks to touch the next, in % of the picture. */
export const trackLayers = [
  { name: "rail", closed: 33.9 },
  { name: "fastening", closed: 28.7 },
  { name: "sleeper", closed: 23.2 },
  { name: "ballast", closed: 11.5 },
  { name: "subballast", closed: 5.1 },
  { name: "soil", closed: 0 },
] as const;
