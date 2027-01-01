import type { PlateName } from "@/lib/plates";

export type ProjectStatusKey = "production" | "demo" | "showcase" | "client";

export type ProjectMeta = {
  slug: string;
  plate: PlateName;
  /** `bleed` goes from side to side of the screen, `edge` from the text to the right side, `beside` takes the place of the window. */
  layout: "bleed" | "edge" | "beside";
  /** The product in use: across the column, or on one side of the text. */
  window?: "full" | "left" | "right";
  msgKey: string;
  name: string;
  statusKey: ProjectStatusKey;
  stack: readonly string[];
  /** Omit when there is no public screenshot: the scene of the project takes its place. */
  image?: string;
  /** Silent film of the project in use, in public/films. "localized" also has an English one, with its own image. */
  film?: "single" | "localized";
  liveHref?: string;
  /** Public repositories only: a private one returns 404 to visitors. */
  repoHref?: string;
  year?: string;
};

export type DifferentialKey =
  | "architecture"
  | "product"
  | "production"
  | "leadership"
  | "ai";

export type ForYouKey = "onboarding" | "runtime" | "business" | "ownership";

export type ContactKey = "Email" | "WhatsApp" | "LinkedIn" | "GitHub";

export type ContactMeta = {
  key: ContactKey;
  value: string;
  href: string;
};

export type StatKey = "Years" | "Clients" | "Fintechs" | "Saas";

export type StatMeta = {
  key: StatKey;
  value: number;
  suffix: string;
};

export type ExperienceKey = "paytheory" | "sttart" | "freelancer" | "datacrazy" | "fcs";

export type ExperienceMeta = {
  key: ExperienceKey;
  year: string;
  current: boolean;
  stack: readonly string[];
  /** The filmed scene of the job, and where it stands: from edge to edge, across the column or on one side of the text. */
  plate: PlateName;
  layout: "bleed" | "wide" | "left" | "right";
  /** Which of the bullets the scene shows. It is read beside the name, before the scene. */
  shows: number;
};

export type SkillCategoryKey =
  | "languages"
  | "frontend"
  | "backend"
  | "data"
  | "devops"
  | "architecture"
  | "ai";

export type SkillCategory = {
  key: SkillCategoryKey;
  items: readonly string[];
};
