# Patrick Almeida — Portfolio

Site pessoal de **Patrick de Almeida Engela** — Full Stack Developer, 5 anos em FinTechs reguladas e SaaS próprios em produção. Baseado em Botucatu-SP, modelo PJ/CLT remoto.

O repositório é tratado como demonstração técnica: arquitetura, tipagem, performance e i18n produção-ready.

**Live:** [patrickendev.com](https://patrickendev.com) · **CV:** [PT](public/cv/patrick-engela-pt.pdf) · [EN](public/cv/patrick-engela-en.pdf) · [ES](public/cv/patrick-engela-es.pdf)

> **For international recruiters —** This is a single-page, scroll-driven portfolio built with Next.js 15 (App Router, RSC), TypeScript strict, Tailwind, Blender films and Lenis. Trilingual (PT/EN/ES) via next-intl, light/dark theme, performance-tuned for Chrome on commodity hardware (lerp-mode Lenis, `content-visibility: auto`, films that load only when near). Code is intentionally readable: zero `any`, discriminated unions, server components by default. See engineering decisions below.

---

## Stack

| Camada | Escolha | Razão |
|---|---|---|
| Framework | **Next.js 15** (App Router) | RSC por padrão, static generation por locale, `next/image` e `next/font` |
| Linguagem | **TypeScript** strict + `noUncheckedIndexedAccess` + `noImplicitOverride` | Zero `any` no código, discriminated unions em vez de strings soltas |
| UI | **React 19** | Server Components, automatic batching |
| Estilo | **Tailwind CSS** + CSS variables RGB | Theming light/dark por classe, tokens semânticos (`ground`, `ink`, `accent`, `sun`) |
| 3D | **Blender** (Cycles), modelado por código | Treze cenas filmadas: cinco trabalhos, quatro projetos, dois diferenciais, a apresentação e o contato |
| Animação | **CSS scroll-driven** | A via de Stack abre com a rolagem, sem JavaScript |
| Scroll | **Lenis** (lerp mode) | Smooth scroll no desktop; desligado em pointers coarse para deixar mobile no scroll nativo |
| i18n | **next-intl** | 3 locales (`pt`, `en`, `es`), `localePrefix: "as-needed"`, metadata e `hreflang` por locale |
| Tema | **next-themes** | Light/dark com classe, SSR-safe |
| Tipografia | **Sofia Sans** + **Sofia Sans Condensed** | Variáveis, servidas pelo próprio site via `next/font`, sem CLS |
| Ícones | **lucide-react** | Só nos controles |

## Decisões de engenharia

- **RSC-first.** Toda section é Server Component por padrão. `"use client"` só onde há motion, state ou browser API (LenisProvider, ThemeToggle, LocaleSwitcher, vídeos).
- **Type-safety estrito.** Discriminated unions para todo identificador semântico (`ProjectStatusKey`, `ForYouKey`, `DifferentialKey`, `ContactKey`, `AppLocale`). `noUncheckedIndexedAccess` ligado força tratamento de indexação. Zero `any`.
- **i18n com contrato.** Toda copy visível em `messages/{pt,en,es}.json`. `lib/data.ts` segura só identificadores não-traduzíveis (slugs, hrefs, anos, status keys). Cada chave existe nos três locales — qualquer um pode virar padrão sem refactor.
- **Performance medida, não estimada:**
  - **Lenis em modo `lerp`** com `autoRaf` (mais leve que o modo `duration`). Desligado em pointers coarse — mobile usa scroll nativo, sempre mais fluido em touch.
  - **`content-visibility: auto`** + `contain-intrinsic-size` em todas as sections abaixo da fold (Projects, Experience, Differentials, Skills, ForYou, Contact). Browser pula layout e paint enquanto estão fora da viewport.
  - **`transition-[transform,color,...]`** com propriedades específicas em vez de `transition-all` (paint cost menor).
  - **Cenas filmadas ao lado dos textos.** Modeladas em Blender por código, entregues como vídeo mudo sobre uma imagem: nenhuma depende da placa de vídeo do visitante, e cada uma carrega só quando se aproxima da tela, com versão menor para celular.
  - **Vídeos dos projetos** carregam só perto da tela, com uma versão menor para celular.
  - **`next/image` em toda imagem**, com `quality` calibrada por uso (Hero 85 + `fetchPriority="high"`, projetos 80 lazy, headshot 80 lazy).
- **Um mundo só.** As cenas usam uma ferrovia com medidas reais (bitola métrica) para mostrar o que cada texto diz: a via que isola cada empresa, o sinal que abre depois da conferência, o motor aquecido antes da chamada.
- **Acessibilidade.** Contraste WCAG AA nos dois temas. `prefers-reduced-motion` respeitado na rolagem e nos vídeos, com um botão que pausa tudo o que se move. Touch targets ≥ 44px em mobile. Safe-areas iOS via `env(safe-area-inset-*)`. Cada cena tem descrição para leitor de tela.
- **Responsividade.** Mobile-first com display type fluido via `clamp()`. Hero stacka em `<md` (portrait acima, conteúdo abaixo). As experiências alternam quatro formatos de cena, sem dois iguais em sequência, e todas viram uma coluna só no celular.

## Estrutura

```
app/[locale]/         layout (fonts, providers, metadata) + page (composição)
components/
  sections/           Hero · About · Projects · Experience · Differentials · Skills · ForYou · Contact
  ui/                 Plate (cena filmada), PlateBeside, Film, MotionButton, CTAButton, ThemeToggle, LocaleSwitcher
  providers/          LenisProvider, ThemeProvider
lib/
  data.ts             perfil, contatos, stats, experiências, projetos (sem copy)
  types.ts            discriminated unions
  plates.ts           cenas filmadas e camadas da via
  utils.ts            cn() = clsx + tailwind-merge
i18n/                 routing, navigation, request (next-intl)
messages/             pt.json (fonte) · en.json · es.json
public/               me/portrait · me/headshot · projects/<slug>.webp · films/ · plates/ · cv/<locale>.pdf
```

## Ordem das sections

`Hero → About → Projects → Experience → Differentials → Skills → ForYou → Contact`

## Como rodar

```bash
npm install
npm run dev          # http://localhost:3000 (pt em /, en em /en, es em /es)
npm run build
npm run typecheck    # tsc --noEmit
npm run lint
npm test             # conteúdo: traduções, dados, arquivos, links e cenas filmadas
npm run build && npx playwright install chromium && npm run test:e2e   # navegador, nos 3 idiomas
```

## Testes

O site é quase todo conteúdo, então os testes protegem o que um visitante perceberia:

- **Conteúdo (Vitest):** os três idiomas têm as mesmas chaves, números e datas; tudo que `lib/data.ts` referencia existe; nenhum link aponta para repositório privado; cada cena filmada tem imagem, três vídeos leves e descrição nos três idiomas.
- **Navegador (Playwright, desktop e celular):** cada idioma abre sem erro no console, o CV baixa, os cards mostram só os links que têm, os vídeos tocam, param no botão e esperam o visitante quando ele pede menos movimento, e a imagem de compartilhamento é gerada.

O CI roda lint, tipos, testes e build em todo pull request.

## Deploy

Vercel, zero config. Static generation por locale via `generateStaticParams`. Domínio: `patrickendev.com`.

## Contato

- **Email:** patrickandreia2505@gmail.com
- **LinkedIn:** [patrick-almeida](https://www.linkedin.com/in/patrick-almeida-64b897237/)
- **GitHub:** [@PatrickEN-dev](https://github.com/PatrickEN-dev)
- **WhatsApp:** +55 14 99133-6409
