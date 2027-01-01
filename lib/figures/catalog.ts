import { ai } from "./drawings/ai";
import { architecture } from "./drawings/architecture";
import { business } from "./drawings/business";
import { datacrazy } from "./drawings/datacrazy";
import { fcs } from "./drawings/fcs";
import { freelancer } from "./drawings/freelancer";
import { layers } from "./drawings/layers";
import { leadership } from "./drawings/leadership";
import { onboarding } from "./drawings/onboarding";
import { ownership } from "./drawings/ownership";
import { paytheory } from "./drawings/paytheory";
import { product } from "./drawings/product";
import { production } from "./drawings/production";
import { reply } from "./drawings/reply";
import { resilience } from "./drawings/resilience";
import { runtime } from "./drawings/runtime";
import { sttart } from "./drawings/sttart";
import type { Figure } from "./figure";
import type { FigureName } from "./frames";

export const catalog: Record<FigureName, Figure> = {
  resilience,
  paytheory,
  sttart,
  freelancer,
  fcs,
  datacrazy,
  architecture,
  product,
  production,
  leadership,
  ai,
  layers,
  onboarding,
  runtime,
  business,
  ownership,
  reply,
};
