import type {
  ContactMeta,
  ExperienceMeta,
  ProjectMeta,
  SkillCategory,
  StatMeta,
} from "@/lib/types";
import type { AppLocale } from "@/i18n/routing";

export const profile = {
  name: "Patrick de Almeida Engela",
  shortName: "Patrick Almeida",
  yearsExperience: 5,
  portrait: "/me/portrait.jpg",
  headshot: "/me/headshot.jpg",
} as const;

export const contacts: readonly ContactMeta[] = [
  { key: "Email", value: "patrickandreia2505@gmail.com", href: "mailto:patrickandreia2505@gmail.com" },
  { key: "WhatsApp", value: "+55 14 99133-6409", href: "https://wa.me/5514991336409" },
  { key: "LinkedIn", value: "patrick-almeida", href: "https://www.linkedin.com/in/patrick-almeida-64b897237/" },
  { key: "GitHub", value: "PatrickEN-dev", href: "https://github.com/PatrickEN-dev" },
];

export function getContacts(locale: AppLocale): readonly ContactMeta[] {
  return locale === "en" ? contacts.filter((c) => c.key !== "WhatsApp") : contacts;
}

export const stats: readonly StatMeta[] = [
  { key: "Years", value: 5, suffix: "" },
  { key: "Clients", value: 4, suffix: "+" },
  { key: "Fintechs", value: 3, suffix: "" },
  { key: "Saas", value: 3, suffix: "+" },
];

const experienceEntries: readonly ExperienceMeta[] = [
  { key: "datacrazy", year: "2022", current: false, stack: ["React", "Next.js", "NestJS", "C# .NET", "Kubernetes"], plate: "yard", layout: "bleed", shows: 0 },
  { key: "fcs", year: "2024", current: false, stack: [".NET Core", "React", "AWS Lambda", "SQL"], plate: "warmup", layout: "wide", shows: 1 },
  { key: "freelancer", year: "2024", current: true, stack: ["Next.js", "NestJS", "N8N", "OpenAI"], plate: "tracklaying", layout: "left", shows: 0 },
  { key: "sttart", year: "2026", current: false, stack: ["Python", "AWS Lambda", "Azure DevOps"], plate: "points", layout: "right", shows: 2 },
  {
    key: "paytheory",
    year: "2026",
    current: true,
    stack: ["TypeScript", "Playwright", "AI Agents", "GitHub Actions", "AWS"],
    plate: "signals",
    layout: "bleed",
    shows: 1,
  },
];

/**
 * Recruiters read a CV newest-first, so the timeline renders in reverse chronological
 * order. Entries sharing a start year are tied apart by `current`: a role still running
 * today is more recent than one that already ended that same year.
 */
function byMostRecentFirst(a: ExperienceMeta, b: ExperienceMeta): number {
  const yearGap = Number(b.year) - Number(a.year);
  if (yearGap !== 0) return yearGap;
  if (a.current !== b.current) return a.current ? -1 : 1;
  return 0;
}

export const experience: readonly ExperienceMeta[] = [...experienceEntries].sort(byMostRecentFirst);

export const projects: readonly ProjectMeta[] = [
  {
    slug: "coldmail",
    plate: "mail",
    layout: "bleed",
    window: "full",
    msgKey: "coldmail",
    name: "Coldmail",
    statusKey: "production",
    stack: ["Next.js", "NestJS", "PostgreSQL", "N8N", "Redis"],
    image: "/projects/coldmail.webp",
    film: "single",
    liveHref: "https://coldmail-bg-ia-labtracker.vercel.app",
    year: "2024",
  },
  {
    slug: "fleet-ops",
    plate: "gate",
    layout: "edge",
    window: "left",
    msgKey: "fleetOps",
    name: "Fleet Ops",
    statusKey: "demo",
    stack: ["Next.js", "TypeScript", "TanStack Query", "WebGL", "Playwright"],
    image: "/projects/fleet-ops.webp",
    film: "localized",
    liveHref: "https://transportadora-modelo.vercel.app",
    year: "2026",
  },
  {
    slug: "cimbre",
    plate: "arch",
    layout: "bleed",
    window: "right",
    msgKey: "cimbre",
    name: "Cimbre · AI Agent",
    statusKey: "showcase",
    stack: ["Python", "FastAPI", "OpenAI", "PostgreSQL", "Next.js"],
    image: "/projects/cimbre.webp",
    film: "localized",
    liveHref: "https://ia-agent-tech-for-humans-frontend.vercel.app",
    repoHref: "https://github.com/PatrickEN-dev/IA-Agent-Tech-For-Humans-Back-end",
    year: "2026",
  },
  {
    slug: "adv-ia",
    plate: "levers",
    layout: "beside",
    msgKey: "advIa",
    name: "ADV-IA",
    statusKey: "client",
    stack: ["LangGraph", "Anthropic", "RAG", "N8N"],
  },
];

export function getProjectMedia({ slug, image, film }: ProjectMeta, locale: AppLocale): { image?: string; film?: string } {
  if (film !== "localized" || locale === "pt") return { image, film: film && slug };
  return { image: image?.replace(".webp", "-en.webp"), film: `${slug}-en` };
}

export const differentialKeys = ["architecture", "product", "production", "leadership", "ai"] as const;

export const forYouKeys = ["onboarding", "runtime", "business", "ownership"] as const;

export const skillsCategories: readonly SkillCategory[] = [
  { key: "languages", items: ["JavaScript", "TypeScript", "C#", "Python"] },
  { key: "frontend", items: ["HTML", "CSS", "React", "Next.js", "Tailwind", "shadcn/ui", "Ant Design"] },
  { key: "backend", items: ["Node.js", "NestJS", "Express", ".NET Core", "Django"] },
  { key: "data", items: ["PostgreSQL", "MySQL", "MongoDB", "Redis", "Prisma", "TypeORM"] },
  { key: "devops", items: ["Docker", "Kubernetes", "GitHub Actions", "Azure DevOps", "AWS", "GCP"] },
  { key: "architecture", items: ["DDD", "SOLID", "Microserviços", "Serverless"] },
  { key: "ai", items: ["LLMs", "RAG", "LangGraph", "Agentes", "N8N"] },
];

const CV_PATH: Record<AppLocale, string> = {
  pt: "/cv/patrick-engela-pt.pdf",
  en: "/cv/patrick-engela-en.pdf",
  es: "/cv/patrick-engela-es.pdf",
};

export function getCvHref(locale: AppLocale): string {
  return CV_PATH[locale];
}

export const getEnglishCertHref = (locale: AppLocale) => `https://cert.efset.org/${locale}/VJSXFm`;
