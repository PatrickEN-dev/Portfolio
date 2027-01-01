import { datacrazy } from "./drawings/datacrazy";
import { fcs } from "./drawings/fcs";
import { freelancer } from "./drawings/freelancer";
import { layers } from "./drawings/layers";
import { paytheory } from "./drawings/paytheory";
import { reply } from "./drawings/reply";
import { sttart } from "./drawings/sttart";
import type { Figure } from "./figure";
import type { FigureName } from "./frames";

export const catalog: Record<FigureName, Figure> = {
  paytheory,
  sttart,
  freelancer,
  fcs,
  datacrazy,
  layers,
  reply,
};
