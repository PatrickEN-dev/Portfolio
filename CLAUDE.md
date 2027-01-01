# CLAUDE.md

Guidance for Claude Code working on Patrick Almeida's portfolio.

## What this is

Single-page, scroll-driven personal portfolio for **Patrick de Almeida Engela** (Full Stack Dev, 5 yrs, FinTechs + SaaS + AI, Botucatu-SP). The site exists to attract PJ/CLT recruiters in Brazil and signal senior-level work.

Tone is **CV-style professional Brazilian Portuguese** — recruiter-friendly, action verbs, quantified results. Reject dry/casual one-liners and LinkedIn clichés ("apaixonado por código", "movido a café", etc).

## Stack

- **Next.js 15** (App Router, React 19, RSC by default)
- **TypeScript strict** with `noUncheckedIndexedAccess` and `noImplicitOverride` — zero `any`
- **Tailwind CSS** with custom design tokens (CSS variables for light/dark)
- **next-intl** for i18n (pt / en / es, default `pt`, `localePrefix: "as-needed"`)
- **next-themes** for light/dark (class strategy)
- **Framer Motion** for scroll/in-view animations — loaded via `LazyMotion` + `domAnimation` in strict mode ([MotionProvider](components/providers/MotionProvider.tsx)): always use `m.*` components (`import { m } from "framer-motion"`), never `motion.*` (throws under strict). Stick to opacity/transform features covered by `domAnimation`.
- **Lenis** for smooth scroll (lerp mode + autoRaf; disabled under `prefers-reduced-motion` and on coarse-pointer devices)
- **Geist Sans + Geist Mono** via `geist` npm package (Fraunces was explicitly rejected)
- **lucide-react** + **react-icons** (`Si*` / `Tb*`) for icons

## Design tokens

Defined as RGB triplets in [app/globals.css](app/globals.css#L5-L26), exposed to Tailwind via [tailwind.config.ts](tailwind.config.ts#L11-L23):

| Token       | Light       | Dark        | Usage                      |
| ----------- | ----------- | ----------- | -------------------------- |
| `linen`     | `#E6E0D5`   | `#0F0D0A`   | base background            |
| `espresso`  | `#1A1611`   | `#F0EBE0`   | text                       |
| `caramel`   | `#7D542E`   | `#D89860`   | accent                     |
| `sand`      | `#D7C8B2`   | `#2A2218`   | secondary surface          |
| `warmgray`  | `#968A78`   | `#8A7F6D`   | tertiary text              |
| `ink/muted/soft` | `#1A1611` / `#4E443A` / `#968A78` | `#F0EBE0` / `#BCB1A0` / `#8A7F6D` | body / muted / decorative |
| `inverse-bg` / `inverse-fg` | `#0F0D0A` / `#F0EBE0` | `#0F0D0A` / `#F0EBE0` | always-dark surface (Contact closer) — does NOT swap with theme |

- Easing: `cubic-bezier(0.22, 1, 0.36, 1)` (exposed as `transition-timing: apple`)
- Display sizes (`display-xl`/`lg`/`md`/`sm`) use `clamp()` for fluid type — see [tailwind.config.ts:40-46](tailwind.config.ts#L40-L46)
- Body status-bar color (`viewport.themeColor`) tracks the light `linen`: `#E6E0D5` — update it together when palette changes
- All cards use [`cardClasses()`](lib/ui-classes.ts#L19-L26) for a unified surface — `rounded-2xl border border-espresso/10 bg-linen`
- All mono labels (eyebrows, tags) use [SectionEyebrow](components/ui/SectionEyebrow.tsx) or `monoLabelClasses()`

## File layout

```
app/
  [locale]/
    layout.tsx        # fonts, providers, metadata + alternates
    page.tsx          # composes all sections
  globals.css         # tokens, grain, reduced-motion, .cv-auto helper, lenis hooks
  areas.css           # wall colour and tokens of each project area
  icon.svg
components/
  sections/           # Hero, About, Projects, Experience, Differentials, Skills, ForYou, Contact
    about/            # AboutFichaTecnica, AboutSummary, AboutStats
    projects/         # ProjectCard, ProjectMedia, ProjectFilm, MotionButton, SceneButton, ProjectStatusBadge, ProjectAreas
    experience/       # ExperienceItem (alternating timeline)
    differentials/    # DifferentialCard, DifferentialPhotoCard
    skills/           # SkillCategoryCard
    for-you/          # ScenarioPanel
  ui/                 # CTAButton, IconCircleButton, SectionEyebrow, RevealText,
                      # SlideIn, ScrollProgress, ThemeToggle, LocaleSwitcher,
                      # BackToTop, SectionFigure, FigureCanvas, FiguresPause
  providers/          # LenisProvider, ThemeProvider
lib/
  data.ts             # profile, contacts, stats, experience, projects, forYouKeys (no copy)
  types.ts            # discriminated types for above
  tech-icons.tsx      # name → icon + brand color mapping
  ui-classes.ts       # cardClasses(), monoLabelClasses()
  scenes/             # the 3D behind the projects: workshop (WebGL2), placing (solids), stage (loop), one file per project, catalog
                      # gl (programs) and pace (slow machines) also serve the figures
  figures/            # the 3D beside the texts: kit (pieces), sheet (printed words), studio (WebGL2), stage (loop), catalog, frames (sizes), one file per figure in drawings/
  motion.ts           # the visitor's one pause for films, scenes and figures
  utils.ts            # cn() = clsx + tailwind-merge
hooks/
  useMounted.ts
  useMediaQuery.ts
i18n/
  routing.ts          # locales + defaults
  navigation.ts       # Link/redirect/usePathname/useRouter
  request.ts          # async messages loader
tests/
  unit/               # content, area, scene and figure checks (vitest)
  e2e/                # smoke, films, project areas and figures (playwright)
messages/             # pt.json (source of truth) + en.json + es.json
middleware.ts         # next-intl middleware
public/
  me/portrait.jpg     # hero portrait
  me/headshot.jpg     # differentials photo card
  projects/<slug>[-en].webp # stills, 1440 × 900 (pre-compressed WebP q80 — don't commit raw PNGs)
  films/<slug>[-en]    # .webm (1440 × 900), -small.webm (960 × 600) and .mp4 (960 × 600, Safari without VP9)
  cv/patrick-engela-<locale>.pdf
```

## Section order

`Hero → About → Projects → Experience → Differentials → Skills → ForYou → Contact`

This order was finalized after user feedback — do not reorder without asking.

## i18n contract

- All visible strings live in `messages/{pt,en,es}.json`. **Never hard-code copy in components** — fetch via `getTranslations()` (RSC) or `useTranslations()` (client).
- `lib/data.ts` only holds **non-translatable identifiers**: slugs, hrefs, image paths, stack lists, years, status keys. Display strings come from i18n via `msgKey` / `statusKey` lookups.
- When adding a new translation key, update **all three** locale files at the same key path.

## Conventions

### Type & data
- **No `any`.** Use discriminated unions (`ProjectStatusKey`, `DifferentialKey`, `ForYouKey`, `ContactKey`, etc).
- **Strict null safety**: `noUncheckedIndexedAccess` is on. Use optional chaining or `??` on indexed lookups.
- **Comments**: avoid them. Code should be self-evident. Only document WHY, never WHAT.

### Components
- **Server-component by default.** Drop to `"use client"` only when there's motion, state, or browser API.
- **Buttons / links to external sites**: use [CTAButton](components/ui/CTAButton.tsx) with `external` (adds `target="_blank" rel="noopener noreferrer"`).
- **Icons**: prefer mapping names through [tech-icons.tsx](lib/tech-icons.tsx). Add new techs to the `TECH` object with a brand color.
- **Cards**: use `cardClasses({ padding })` instead of re-inventing the surface.
- **Images**: use `next/image` everywhere. Calibrate `quality` per use (Hero 85 + `fetchPriority="high"`, projetos 80 lazy, headshot 80 lazy). Project screenshots have a state-driven error fallback in [ProjectMedia](components/sections/projects/ProjectMedia.tsx).
- **No new providers without checking [layout.tsx](app/[locale]/layout.tsx)** — order matters (NextIntl → Theme → Lenis → Motion).
- **Client i18n payload is trimmed**: `NextIntlClientProvider` only receives the `ui` namespace. If a new client component needs another namespace, add it explicitly in [layout.tsx](app/[locale]/layout.tsx) — don't pass all messages back.

### Project areas and films
- **Each project has its own area**: [ProjectAreas](components/sections/projects/ProjectAreas.tsx) puts `data-wall` and `data-area` on `<html>` with the last project whose top has passed the middle of the screen. Colours live in [areas.css](app/areas.css), keyed by slug, for both themes. A new project needs its four rules there and a scene in `lib/scenes/catalog.ts` (`tests/unit/scenes.test.ts` checks both).
- **Tokens never glide.** The wall glides for 600 ms and the tokens of `.area` swap in one frame half way. Interpolating them makes text vanish into the wall and restyles some 200 elements per frame.
- **`.area` = `#projetos` + the fixed controls.** They follow the colours of the area, so don't give them `dark:` classes.
- **Contrast is WCAG AA on every wall**, also over the scene. Check it again when a colour changes.
- **The 3D is our own WebGL2** (no library), loaded only when the section is near. One canvas for the section, no frames off screen or in a hidden tab, one still picture under `prefers-reduced-motion`, and the plain wall without WebGL2, without a graphics card (CI included) or when frames stay slow at the lowest resolution. The loop sleeps when the picture stops changing. A scene is a pure function of time and place: it keeps no state.
- **The section uses `overflow-clip`**, because `overflow-hidden` would break the sticky canvas.
- **Films are silent, start alone on the screen and load only when near.** Under `prefers-reduced-motion`, data saver or a browser that refuses to play alone, they wait for the button. The button follows what the visitor wants, not whether the film is moving, and the button of any window pauses all films and scenes (WCAG 2.2.2, `lib/motion.ts`). `film: "localized"` in `lib/data.ts` means `/en` and `/es` get the `-en` files. Only fictional data may appear. The size limits are in `tests/unit/content.test.ts`.

### Section figures
- **Each figure tells what the text beside it says.** [SectionFigure](components/ui/SectionFigure.tsx) places it. Each job uses its own key as the name, Skills has `layers` and Contact has `reply`. The other sections have none on purpose: Patrick found that small figures beside every text cluttered the page. Don't bring them back.
- **Its words live in the `figures` namespace** and repeat numbers of the text (28 min, 93%, 5s → 0.9s, 1000 companies): change both together, in the three locales. They are printed on the pieces, so look at the longest language, usually Spanish.
- A new job needs a file in `lib/figures/drawings/`, a size in `frames.ts`, a line in `catalog.ts` and its words. `tests/unit/figures.test.ts` checks that, and that no figure asks for a print it does not have.
- **One hidden WebGL2 canvas draws them all** and copies each picture to the canvas of the page, because browsers limit the open contexts. A figure is a pure function of its seconds: it keeps no state. Nothing is drawn off the screen, and the loop sleeps when no picture changes.
- **A figure starts when a good part of it is on the screen, plays once and rests at `pose`,** so nothing moves beside a text that is being read. `pose` is also the still picture of `prefers-reduced-motion` and of slow machines, so the story must be complete there.
- **Without WebGL2 or a graphics card (CI included) `<html data-figures="off">` closes their places** and the page looks as it did without them. Whatever makes room for a figure needs its `no-3d:` counterpart (variant in [tailwind.config.ts](tailwind.config.ts)).
- **Big shaders compile aside** (`buildProgramAside`): waiting for them froze the page for 0.7 s when it opened.
- [FiguresPause](components/ui/FiguresPause.tsx) shows while a figure moves, and stops the films and the scenes too. It is a circle so that it fits in the 48 px margin and stays off the text from tablets up.

### Animation & scroll (performance-tuned, don't regress)
- **An `IntersectionObserver` gets several notices at once on a busy page.** Read the last one (`entries.at(-1)`) or any of them (`entries.some`), never only the first: a figure that came near would never appear.
- **Animations must respect `prefers-reduced-motion`** — use Framer's `useReducedMotion()` or check inside effects (see [LenisProvider](components/providers/LenisProvider.tsx#L8-L9)).
- **Lenis config is fixed**: `lerp: 0.12` + `autoRaf: true` + `syncTouch: false`. Disabled when `prefers-reduced-motion: reduce` OR `pointer: coarse`. Don't switch to `duration` mode — heavier on Chrome.
- **`ScrollProgress` uses `scrollYProgress` directly**. Do NOT add `useSpring` — Lenis already smooths the values and the spring duplicates work each frame. It renders only the active variant (mobile bar or desktop line) after mount via `matchMedia` — keep it that way.
- **Hero headline reveal is CSS-only** (`.reveal-word` keyframes in globals.css, rendered by the server-component [RevealText](components/ui/RevealText.tsx)). Don't reintroduce JS-driven mount animations on the hero H1 — the text must paint before hydration (LCP).
- **`whileInView` consolidation**: when child motion elements all enter the viewport together (a grid of cards visible at once, or stacked items in the same row), drive them from a single parent with `staggerChildren` instead of giving each one its own observer. See [AboutFichaTecnica](components/sections/about/AboutFichaTecnica.tsx), [ScenarioPanel](components/sections/for-you/ScenarioPanel.tsx), [ExperienceItem](components/sections/experience/ExperienceItem.tsx). When cards are tall and enter at different scroll positions (Projects, Differentials, Skills cards), keep one observer per card.
- **`BackToTop` uses IntersectionObserver**, not a scroll listener. Don't reintroduce `addEventListener("scroll")` for visibility toggles.
- **`transition-all` is banned.** Use specific properties: `transition-[transform,color,border-color,background-color]`. Paint cost matters.
- **`content-visibility: auto`** via the `.cv-auto` class is applied on every section below the fold (Projects, Experience, Differentials, Skills, ForYou, Contact). The class also sets `contain-intrinsic-size` to stabilize scrollbars. When adding a new section below the fold, add `cv-auto` to its outer `<section>`.

## Scripts

```bash
npm install
npm run dev        # http://localhost:3000  (default locale at /, en at /en, es at /es)
npm run build
npm run lint
npm run typecheck  # tsc --noEmit
npm test           # vitest: content parity across locales, data references, files, links, project areas, scenes and figures
npm run test:e2e   # playwright: smoke on 3 locales, films, areas and figures (needs `npm run build` first)
```

`tests/unit/content.test.ts` fails when a locale misses a key, or quotes different numbers or dates. A new `repoHref` must be public and added to `PUBLIC_REPOS` there. CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs everything on pull requests.

## Responsive strategy

Mobile-first, single breakpoint cascade: base → `sm:` (640) → `md:` (768) → `lg:` (1024) → `xl:` (1280).

- Fluid display type via `clamp()` (already baked into the `display-*` font-size tokens)
- Section padding pattern: `px-6 md:px-12 py-20 md:py-32` (Experience gets `md:py-40`; Projects gets `pt-20 md:pt-40 pb-44 md:pb-72`, room for the last scene and the closing gradient)
- Hero swaps to a single-column stack on `<md`, portrait first (`order-1`), content second (`order-2`)
- The fixed UI chrome (ThemeToggle right-5, LocaleSwitcher right-20, ScrollProgress right edge, FiguresPause bottom left, BackToTop bottom right) stays on both sizes — keep their z-index and don't overlap them
- Touch targets: keep interactive elements ≥ 44 × 44 px on mobile
- Respect iOS safe areas with `env(safe-area-inset-*)` when adding bottom-anchored UI

## Deploy

Vercel, zero config. The repo is already wired for Vercel via `next` defaults. Domain target: `patrickendev.com`.

## Reference docs

- [README.md](README.md) — public-facing intro (bilingual)
- [prompt-portfolio-patrick-v2.md](prompt-portfolio-patrick-v2.md) — original brief (historical; the CV-style copy override in project memory takes precedence)
