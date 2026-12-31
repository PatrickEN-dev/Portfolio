import { advIa } from "./adv-ia";
import { cimbre } from "./cimbre";
import { coldmail } from "./coldmail";
import { fleetOps } from "./fleet-ops";
import type { Scene } from "./scene";

/** By the slug of the project. */
export const scenes: Record<string, Scene> = {
  "adv-ia": advIa,
  coldmail,
  "fleet-ops": fleetOps,
  cimbre,
};
