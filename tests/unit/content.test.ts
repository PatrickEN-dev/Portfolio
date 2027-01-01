import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  differentialKeys,
  experience,
  forYouKeys,
  getCvHref,
  getProjectMedia,
  profile,
  projects,
  skillsCategories,
  stats,
} from "@/lib/data";
import { plates, trackLayers, type PlateName } from "@/lib/plates";
import { routing, type AppLocale } from "@/i18n/routing";
import en from "@/messages/en.json";
import es from "@/messages/es.json";
import pt from "@/messages/pt.json";

type Node = string | readonly Node[] | { readonly [key: string]: Node };

const messages: Record<AppLocale, Node> = { pt, en, es };
const locales = routing.locales;

/** Confirmed public. A private repository is a 404 for whoever clicks the link. */
const PUBLIC_REPOS = [
  "https://github.com/PatrickEN-dev/IA-Agent-Tech-For-Humans-Back-end",
];

const MONTHS: Record<string, number> = {
  jan: 1, ene: 1, feb: 2, fev: 2, mar: 3, apr: 4, abr: 4, may: 5, mai: 5, jun: 6,
  jul: 7, aug: 8, ago: 8, sep: 9, set: 9, oct: 10, out: 10, nov: 11, dec: 12, dic: 12, dez: 12,
};

function leaves(node: Node, prefix = ""): [string, string][] {
  if (typeof node === "string") return [[prefix, node]];
  return Object.entries(node).flatMap(([key, value]) => leaves(value, prefix ? `${prefix}.${key}` : key));
}

function text(locale: AppLocale, key: string): string {
  const found = leaves(messages[locale]).filter(([k]) => k === key || k.startsWith(`${key}.`));
  return found.map(([, value]) => value).join("\n");
}

const numbersIn = (value: string) => (value.replace(/(\d),(\d{1,2})(?!\d)/g, "$1.$2").match(/\d+(\.\d+)?/g) ?? []).sort();

const datesIn = (value: string) =>
  [...value.matchAll(/([A-Za-z]{3})\/(\d{4})/g)].map(([, month = "", year]) => `${year}-${MONTHS[month.toLowerCase()]}`);

describe("translations", () => {
  it.each(locales)("%s has exactly the same keys as the default locale", (locale) => {
    const keys = (l: AppLocale) => leaves(messages[l]).map(([key]) => key).sort();
    expect(keys(locale)).toEqual(keys(routing.defaultLocale));
  });

  it.each(locales)("%s has no empty text", (locale) => {
    expect(leaves(messages[locale]).filter(([, value]) => value.trim() === "")).toEqual([]);
  });
});

describe("content referenced by lib/data.ts", () => {
  const required = [
    ...projects.flatMap((p) => [`projects.items.${p.msgKey}.tagline`, `projects.items.${p.msgKey}.metric`, `projects.status.${p.statusKey}`]),
    ...projects.flatMap((p) => (p.film ? [`projects.items.${p.msgKey}.film`] : [])),
    ...experience.flatMap((e) => ["company", "role", "period", "bullets"].map((field) => `experience.items.${e.key}.${field}`)),
    ...experience.map((e) => `experience.items.${e.key}.bullets.${e.shows}`),
    ...stats.map((s) => `about.stat${s.key}`),
    ...differentialKeys.map((key) => `differentials.items.${key}.title`),
    ...forYouKeys.map((key) => `forYou.items.${key}.scenario`),
    ...skillsCategories.map((c) => `skills.categories.${c.key}`),
    ...[...Object.keys(plates), "track"].flatMap((name) => [`plates.${name}.alt`, `plates.${name}.caption`]),
  ];

  it.each(locales)("is translated in %s", (locale) => {
    expect(required.filter((key) => text(locale, key) === "")).toEqual([]);
  });
});

describe("the three languages tell the same story", () => {
  const claims = [
    "hero.subtitle",
    "metadata.ogDescription",
    "projects.intro",
    ...projects.map((p) => `projects.items.${p.msgKey}.metric`),
    ...experience.map((e) => `experience.items.${e.key}.bullets`),
  ];

  it.each(claims)("%s quotes the same numbers", (key) => {
    const expected = numbersIn(text("en", key));
    for (const locale of locales) expect(numbersIn(text(locale, key)), locale).toEqual(expected);
  });

  it.each(experience.map((e) => [e.key, e.year] as const))("%s has the same dates, starting in %s", (key, year) => {
    const expected = datesIn(text("en", `experience.items.${key}.period`));
    expect(expected[0]).toMatch(new RegExp(`^${year}-\\d+$`));
    for (const locale of locales) expect(datesIn(text(locale, `experience.items.${key}.period`)), locale).toEqual(expected);
  });
});

describe("files and links", () => {
  const publicFile = (href: string) => path.join(process.cwd(), "public", href);
  const media = projects.flatMap((p) => locales.map((locale) => getProjectMedia(p, locale)));
  const images = new Set(media.flatMap(({ image }) => image ?? []));
  const films = new Set(media.flatMap(({ film }) => film ?? []));

  it.each(locales)("the %s CV is a PDF in public/", (locale) => {
    expect(readFileSync(publicFile(getCvHref(locale))).subarray(0, 5).toString()).toBe("%PDF-");
  });

  it.each([profile.portrait, profile.headshot, ...images])("%s exists", (href) => {
    expect(existsSync(publicFile(href))).toBe(true);
  });

  it.each([...films])("the %s film stays light enough to start alone", (film) => {
    const megabytes = (file: string) => statSync(publicFile(`films/${file}`)).size / 1024 ** 2;
    expect(megabytes(`${film}.webm`)).toBeLessThan(3.5);
    expect(megabytes(`${film}-small.webm`)).toBeLessThan(1.5);
    expect(megabytes(`${film}.mp4`)).toBeLessThan(3);
  });

  it.each(Object.keys(plates) as PlateName[])("the %s scene has its picture and three light films", (name) => {
    const megabytes = (file: string) => statSync(publicFile(`plates/${file}`)).size / 1024 ** 2;
    expect(megabytes(`${name}.webp`)).toBeLessThan(0.5);
    expect(megabytes(`${name}.webm`)).toBeLessThan(3.5);
    expect(megabytes(`${name}-small.webm`)).toBeLessThan(1.2);
    expect(megabytes(`${name}.mp4`)).toBeLessThan(2.5);
  });

  it("the wagon and every layer of the track have a picture, and each layer sinks less than the one over it", () => {
    for (const name of [...trackLayers.map((layer) => layer.name), "shadow"]) expect(existsSync(publicFile(`plates/track-${name}.webp`)), name).toBe(true);
    expect(existsSync(publicFile("plates/wagon.webp"))).toBe(true);
    const falls = trackLayers.map(({ closed }) => closed);
    expect(falls).toEqual(falls.toSorted((a, b) => b - a));
  });

  it("only links to repositories known to be public", () => {
    const linked = projects.flatMap((p) => p.repoHref ?? []);
    expect(linked.filter((href) => !PUBLIC_REPOS.includes(href))).toEqual([]);
  });
});
