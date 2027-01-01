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
- **No animation library and no WebGL**: what moves is a film or CSS.
- **Lenis** for smooth scroll (lerp mode + autoRaf; disabled under `prefers-reduced-motion` and on coarse-pointer devices)
- **Sofia Sans + Sofia Sans Condensed** via `next/font/google` (text and display)
- **lucide-react** for the few icons of the controls. The page itself uses no line icons

## Identity

One railway world, filmed: the track, the yard and the locomotive 4012 say in each section what the text beside them says. It is rendered in Blender, and the page around it stays quiet.

- **What is out, on purpose**: eyebrows in mono, pills, cards with borders, icon grids, diffuse shadows, rounded pictures, controls floating over the text. They are what makes a page look generated.
- Pictures are cut hard at the edge of the screen or of the column. Only the windows of the projects and the buttons have a small radius.
- Colours come from the photo of the Hero: sky, night, pasture green, and the yellow of the wagons.

| Token | Light | Dark | Usage |
| --- | --- | --- | --- |
| `ground` | `#E4E7E8` | `#14233B` | background of the page |
| `band` | `#CDD3D6` | `#1E3252` | place of a picture before it loads |
| `ink` / `ink-muted` | `#12213A` / `#424D5E` | `#EDF3FA` / `#AEBED4` | text |
| `accent` | `#1D5B3A` | `#8FD3A6` | the bold result of each job, and the result of each project (there it is `sun`) |
| `sun` | `#F2B632` | `#F6C453` | the main button, the underline of the `CTAButton` links and of the contacts under the pointer, the active language, selection |
| `.night` | `#101B30` / `#EDF3FA` | the same | class that turns Projects and Contact dark in both themes, by changing the tokens above |
| `.wagon` | `#F2B632` / `#12213A` | the same | class that paints ForYou with the yellow of the wagons in both themes: the one moment of full color. The section is the side of a wagon, and `wagon.webp` under the text is its frame, hoppers and wheels |

- They are RGB triplets in [app/globals.css](app/globals.css), exposed to Tailwind in [tailwind.config.ts](tailwind.config.ts). Keep `viewport.themeColor` in [layout.tsx](app/[locale]/layout.tsx) equal to `ground`.
- Easing: `cubic-bezier(0.22, 1, 0.36, 1)` (`ease-apple`). Display sizes (`display-xl`/`lg`/`md`/`sm`) use `clamp()`.

## File layout

```
app/
  [locale]/
    layout.tsx        # fonts, providers, metadata + alternates
    page.tsx          # composes all sections
  globals.css         # tokens, reduced-motion, opening of the track, .cv-auto helper, lenis hooks
  icon.svg
components/
  sections/           # Hero, About, Projects, Experience, Differentials, Skills, ForYou, Contact
    projects/         # ProjectCard, ProjectMedia
    experience/       # ExperienceItem (four layouts)
  ui/                 # Plate (a filmed scene and its caption), PlateBeside (a scene beside its text), Film (any silent film), MotionButton,
                      # CTAButton, ThemeToggle, LocaleSwitcher
  providers/          # LenisProvider, ThemeProvider
lib/
  data.ts             # profile, contacts, stats, experience, projects, forYouKeys (no copy)
  types.ts            # discriminated types for above
  plates.ts           # the filmed scenes: size, loop or not, and the layers of the track
  motion.ts           # the visitor's one pause for everything that moves
  utils.ts            # cn() = clsx + tailwind-merge
hooks/
  useMounted.ts
  useMediaQuery.ts
i18n/
  routing.ts          # locales + defaults
  navigation.ts       # Link/redirect/usePathname/useRouter
  request.ts          # async messages loader
tests/
  unit/               # content and plates (vitest)
  e2e/                # smoke and films (playwright)
messages/             # pt.json (source of truth) + en.json + es.json
middleware.ts         # next-intl middleware
public/
  me/portrait.jpg     # hero portrait
  me/headshot.jpg     # differentials photo card
  projects/<slug>[-en].webp # stills, 1440 × 900 (pre-compressed WebP q80 — don't commit raw PNGs)
  films/<slug>[-en]    # .webm (1440 × 900), -small.webm (960 × 600) and .mp4 (960 × 600, Safari without VP9)
  plates/<name>        # .webp still, .webm, -small.webm and .mp4 of each filmed scene; track-<layer>.webp and track-shadow.webp; wagon.webp; share.jpg (link preview)
  cv/patrick-engela-<locale>.pdf
```

## Section order

`Hero → About → Projects → Experience → Differentials → Skills → ForYou → Contact`

This order was finalized after user feedback — do not reorder without asking.

## i18n contract

- All visible strings live in `messages/{pt,en,es}.json`. **Never hard-code copy in components** — fetch via `getTranslations()` (RSC) or `useTranslations()` (client).
- `lib/data.ts` only holds **non-translatable identifiers**: slugs, hrefs, image paths, stack lists, years, status keys. Display strings come from i18n via `msgKey` / `statusKey` lookups.
- When adding a new translation key, update **all three** locale files at the same key path.
- The numbers that have to be read at once (`<b>de 1h para 28 min</b>`) use no-break spaces, and a word with a hyphen in large type has a word joiner (U+2060) after it. Keep them when editing the copy.

## Conventions

### Type & data
- **No `any`.** Use discriminated unions (`ProjectStatusKey`, `DifferentialKey`, `ForYouKey`, `ContactKey`, etc).
- **Strict null safety**: `noUncheckedIndexedAccess` is on. Use optional chaining or `??` on indexed lookups.
- **Comments**: avoid them. Code should be self-evident. Only document WHY, never WHAT.

### Components
- **Server-component by default.** Drop to `"use client"` only when there's motion, state, or browser API.
- **Buttons / links to external sites**: use [CTAButton](components/ui/CTAButton.tsx) with `external` (adds `target="_blank" rel="noopener noreferrer"`).
- **Images**: use `next/image` everywhere. Calibrate `quality` per use (Hero 85 + `fetchPriority="high"`, projetos 80 lazy, headshot 80 lazy). Project screenshots have a state-driven error fallback in [ProjectMedia](components/sections/projects/ProjectMedia.tsx).
- **No new providers without checking [layout.tsx](app/[locale]/layout.tsx)** — order matters (NextIntl → Theme → Lenis).
- **Client i18n payload is trimmed**: `NextIntlClientProvider` only receives the `ui` namespace. If a new client component needs another namespace, add it explicitly in [layout.tsx](app/[locale]/layout.tsx) — don't pass all messages back.

### Filmed scenes (plates)
- **Each one tells what the text beside it says**, and its caption (`plates.<name>` in the messages) names the object in one short sentence. Half of the captions only describe the object, like the caption of a photograph; the other half explains the link in common words. Twelve times "this object does X, and the software does the same" reads as generated. Nothing moves on the two photos (Hero and headshot).
- **One rule for the caption**: right under its picture, on the left, with the icon that pauses it on the right of the same line. The product windows have the same icon in the same place. Only Contact, where the picture is a background, keeps it over the picture.
- [Plate](components/ui/Plate.tsx) shows the still at once and the film over it when it comes near. The name of the job or of the project always comes before its scene, on a phone too. A film that does not `loop` rests on its last frame. Under `prefers-reduced-motion` the still stays, so it must tell the whole story.
- **They are opaque pictures, not live 3D**: no WebGL and no graphics card needed. The Blender scripts live outside the repository, in `portfolio-animacoes-3d-v3/blender` beside it.
- The track of Skills is six transparent layers of one drawing, opened by the scroll in CSS. `closed` in [plates.ts](lib/plates.ts) comes from the render: recompute it if the camera changes.
- `layout` in `lib/data.ts` gives each job and each project its own format (`bleed`, `wide`, `left`, `right`). Don't put two equal ones in a row. Differentials shows its two scenes whole, side by side.
- **In a job, the result that the scene shows is read beside the name, before the scene** (`shows` in `lib/data.ts` is its bullet). Who scrolls fast reads the number first, and the scene explains itself.

### Projects
- **Each project opens with its name, then its own night scene**, and the film of the product in use stands under it. `window` in `lib/data.ts` gives each product its own size (`full`, `left`, `right`). `plate` and `layout` in `lib/data.ts` choose the scene and its place: `bleed` (side to side), `edge` (from the text to the right edge of the screen) or `beside` (in the place of the window). The name always starts on the left line of the page. Only the CV button is solid `sun`: everything else is a link.
- **A project without a public picture (ADV-IA)** has no window: use `beside`.
- **Films are silent, start alone on the screen and load only when near.** Under `prefers-reduced-motion`, data saver or a browser that refuses to play alone, each film waits for its own button. The button follows what the visitor wants, not whether the film is moving, except after a film that plays once has ended: then it plays that one again. The button of any film pauses everything that moves (WCAG 2.2.2, `lib/motion.ts`). The picture under the film carries the description (`alt`), and the film is hidden from screen readers. A box of up to 960 real pixels gets the `-small` file. `film: "localized"` in `lib/data.ts` means `/en` and `/es` get the `-en` files. Only fictional data may appear. The size limits are in `tests/unit/content.test.ts`.

### Animation & scroll (performance-tuned, don't regress)
- **An `IntersectionObserver` gets several notices at once on a busy page.** Read the last one (`entries.at(-1)`) or any of them (`entries.some`), never only the first: a film that came near would never start.
- **Animations must respect `prefers-reduced-motion`** — use `motion-safe:`, `useMediaQuery` or check inside effects (see [LenisProvider](components/providers/LenisProvider.tsx#L8-L9)).
- **Lenis config is fixed**: `lerp: 0.12` + `autoRaf: true` + `syncTouch: false`. Disabled when `prefers-reduced-motion: reduce` OR `pointer: coarse`. Don't switch to `duration` mode — heavier on Chrome.
- **`transition-all` is banned.** Use specific properties: `transition-[transform,color,border-color,background-color]`. Paint cost matters.
- **`content-visibility: auto`** via the `.cv-auto` class is applied on every section below the fold (Projects, Experience, Differentials, Skills, ForYou, Contact). The class also sets `contain-intrinsic-size` from `--tall`, the measured height of the section without its padding at each breakpoint. Measure it again when a section changes height, or the page jumps for who reloads in the middle of it. When adding a new section below the fold, add `cv-auto` and its `--tall` to the outer `<section>`.

## Scripts

```bash
npm install
npm run dev        # http://localhost:3000  (default locale at /, en at /en, es at /es)
npm run build
npm run lint
npm run typecheck  # tsc --noEmit
npm test           # vitest: content parity across locales, data references, files, links and plates
npm run test:e2e   # playwright: smoke on 3 locales and films (needs `npm run build` first)
```

`tests/unit/content.test.ts` fails when a locale misses a key, or quotes different numbers or dates. A new `repoHref` must be public and added to `PUBLIC_REPOS` there. CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs everything on pull requests.

## Responsive strategy

Mobile-first, single breakpoint cascade: base → `sm:` (640) → `md:` (768) → `lg:` (1024) → `xl:` (1280).

- Fluid display type via `clamp()` (already baked into the `display-*` font-size tokens)
- One column: the `.column` class, on the element inside the `<section>` (never padding on the section itself), and the text of the Hero starts on the same line. Sections breathe with `pb-20 md:pb-44`
- Hero swaps to a single-column stack on `<md`, portrait first (`order-1`), content second (`order-2`)
- Theme and language stand on the line of the name in the Hero, never over the photo. Nothing floats over the text: the way back to the top is a link in the footer
- Touch targets: keep interactive elements ≥ 44 × 44 px on mobile
- Respect iOS safe areas with `env(safe-area-inset-*)` when adding bottom-anchored UI

## Deploy

Vercel, zero config. The repo is already wired for Vercel via `next` defaults. Domain target: `patrickendev.com`.

## Reference docs

- [README.md](README.md) — public-facing intro (bilingual)
- [prompt-portfolio-patrick-v2.md](prompt-portfolio-patrick-v2.md) — original brief (historical; the CV-style copy override in project memory takes precedence)
