# Patrick Almeida — Portfolio

Site pessoal de **Patrick de Almeida Engela** — Full Stack Developer, 5 anos em FinTechs reguladas e SaaS próprios em produção. Baseado em Botucatu-SP, modelo PJ/CLT remoto.

O repositório é tratado como demonstração técnica: arquitetura, tipagem, performance e i18n produção-ready.

**Live:** [patrickendev.com](https://patrickendev.com) · **CV:** [PT](public/cv/patrick-engela-pt.pdf) · [EN](public/cv/patrick-engela-en.pdf) · [ES](public/cv/patrick-engela-es.pdf)

> **For international recruiters —** This is a single-page, scroll-driven portfolio built with Next.js 15 (App Router, RSC), TypeScript strict, Tailwind, Framer Motion and Lenis. Trilingual (PT/EN/ES) via next-intl, light/dark theme, performance-tuned for Chrome on commodity hardware (lerp-mode Lenis, `content-visibility: auto`, IntersectionObserver consolidation). Code is intentionally readable: zero `any`, discriminated unions, server components by default. See engineering decisions below.

---

## Stack

| Camada | Escolha | Razão |
|---|---|---|
| Framework | **Next.js 15** (App Router) | RSC por padrão, static generation por locale, `next/image` e `next/font` |
| Linguagem | **TypeScript** strict + `noUncheckedIndexedAccess` + `noImplicitOverride` | Zero `any` no código, discriminated unions em vez de strings soltas |
| UI | **React 19** | Server Components, automatic batching |
| Estilo | **Tailwind CSS** + CSS variables RGB | Theming light/dark por classe, tokens semânticos (`linen`, `espresso`, `caramel`, `sand`, `ink`/`muted`/`soft`) |
| Animação | **Framer Motion** | Entrance via `whileInView` + IntersectionObserver, consolidado com `staggerChildren` quando filhos entram juntos |
| Scroll | **Lenis** (lerp mode) | Smooth scroll no desktop; desligado em pointers coarse para deixar mobile no scroll nativo |
| i18n | **next-intl** | 3 locales (`pt`, `en`, `es`), `localePrefix: "as-needed"`, metadata e `hreflang` por locale |
| Tema | **next-themes** | Light/dark com classe, SSR-safe |
| Tipografia | **Geist Sans + Geist Mono** (`geist`) | Variável, otimizada via `next/font`, sem CLS |
| Ícones | **lucide-react** + **react-icons** (`Si*` / `Tb*`) | Mapeados em `lib/tech-icons.tsx` com cor da marca |

## Decisões de engenharia

- **RSC-first.** Toda section é Server Component por padrão. `"use client"` só onde há motion, state ou browser API (LenisProvider, ThemeToggle, LocaleSwitcher, ScrollProgress, motion components).
- **Type-safety estrito.** Discriminated unions para todo identificador semântico (`ProjectStatusKey`, `ForYouKey`, `DifferentialKey`, `ContactKey`, `AppLocale`). `noUncheckedIndexedAccess` ligado força tratamento de indexação. Zero `any`.
- **i18n com contrato.** Toda copy visível em `messages/{pt,en,es}.json`. `lib/data.ts` segura só identificadores não-traduzíveis (slugs, hrefs, anos, status keys). Cada chave existe nos três locales — qualquer um pode virar padrão sem refactor.
- **Performance medida, não estimada:**
  - **Lenis em modo `lerp`** com `autoRaf` (mais leve que o modo `duration`). Desligado em pointers coarse — mobile usa scroll nativo, sempre mais fluido em touch.
  - **`ScrollProgress` sem `useSpring`.** Lenis já entrega valores suavizados; o spring duplicava trabalho a cada frame de scroll.
  - **`content-visibility: auto`** + `contain-intrinsic-size` em todas as sections abaixo da fold (Projects, Experience, Differentials, Skills, ForYou, Contact). Browser pula layout e paint enquanto estão fora da viewport.
  - **IntersectionObservers consolidados** via `staggerChildren` quando filhos entram juntos (AboutFichaTecnica: 6→1, ScenarioPanel: 4→1, ExperienceItem: 2→1 por item).
  - **`BackToTop` via IntersectionObserver** com sentinela em `top:90vh` em vez de listener de scroll — zero trabalho durante scroll.
  - **`transition-[transform,color,...]`** com propriedades específicas em vez de `transition-all` (paint cost menor).
  - **3D próprio em WebGL2 na seção de projetos**, sem biblioteca: um único canvas, carregado só quando a seção se aproxima e parado fora da tela ou em aba oculta.
  - **Figuras 3D ao lado dos textos**, no mesmo espírito: um contexto WebGL2 oculto desenha as 7 (uma por experiência, a da stack e a do contato) e copia cada uma para o seu lugar na página. Cada uma toca uma vez e para. Só o que está na tela é desenhado, e o laço dorme quando nenhuma imagem muda. Sem placa de vídeo, o espaço delas se fecha.
  - **Vídeos dos projetos** carregam só perto da tela, com uma versão menor para celular.
  - **`next/image` em toda imagem**, com `quality` calibrada por uso (Hero 85 + `fetchPriority="high"`, projetos 80 lazy, headshot 80 lazy).
- **Áreas temáticas.** Cada projeto tem cor e cena 3D próprias. Só o fundo desliza de uma cor para a outra; os tokens de texto trocam em um único quadro, para o texto nunca sumir no meio da passagem.
- **Acessibilidade.** Contraste WCAG AA em todas as áreas, nos dois temas. `prefers-reduced-motion` respeitado em Lenis, RevealText, SlideIn, ScenarioPanel, BackToTop, vídeos, cenas e figuras 3D, com um botão que pausa tudo o que se move. Touch targets ≥ 44px em mobile. Safe-areas iOS via `env(safe-area-inset-*)`. `aria-label` em todo chrome flutuante.
- **Responsividade.** Mobile-first com display type fluido via `clamp()`. Hero stacka em `<md` (portrait acima, conteúdo abaixo). Chrome flutuante (ThemeToggle, LocaleSwitcher, ScrollProgress) com z-index estável em ambos os tamanhos.

## Estrutura

```
app/[locale]/         layout (fonts, providers, metadata) + page (composição)
components/
  sections/           Hero · About · Projects · Experience · Differentials · Skills · ForYou · Contact
  ui/                 CTAButton, IconCircleButton, SectionEyebrow, RevealText, SlideIn,
                      ScrollProgress, ThemeToggle, LocaleSwitcher, BackToTop, SectionFigure
  providers/          LenisProvider, ThemeProvider
lib/
  data.ts             perfil, contatos, stats, experiências, projetos (sem copy)
  types.ts            discriminated unions
  tech-icons.tsx      tech → ícone + cor da marca
  ui-classes.ts       cardClasses(), monoLabelClasses()
  scenes/             3D dos projetos: motor WebGL2, loop e uma cena por projeto
  figures/            3D ao lado dos textos: peças, palavras impressas, motor e uma figura por arquivo
  utils.ts            cn() = clsx + tailwind-merge
i18n/                 routing, navigation, request (next-intl)
messages/             pt.json (fonte) · en.json · es.json
public/               me/portrait · me/headshot · projects/<slug>.webp · films/ · cv/<locale>.pdf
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
npm test             # conteúdo: traduções, dados, arquivos, links, cenas e figuras 3D
npm run build && npx playwright install chromium && npm run test:e2e   # navegador, nos 3 idiomas
```

## Testes

O site é quase todo conteúdo, então os testes protegem o que um visitante perceberia:

- **Conteúdo (Vitest):** os três idiomas têm as mesmas chaves, números e datas; tudo que `lib/data.ts` referencia existe; nenhum link aponta para repositório privado; cada projeto tem as cores da sua área nos dois temas e uma cena 3D que se mantém íntegra no celular e no computador; cada experiência tem a sua figura 3D.
- **Navegador (Playwright, desktop e celular):** cada idioma abre sem erro no console, o CV baixa, os cards mostram só os links que têm, os vídeos tocam e param no botão, cada projeto traz a cor da sua área, as figuras 3D se movem, pausam e somem sem placa de vídeo, e a imagem de compartilhamento é gerada.

O CI roda lint, tipos, testes e build em todo pull request.

## Deploy

Vercel, zero config. Static generation por locale via `generateStaticParams`. Domínio: `patrickendev.com`.

## Contato

- **Email:** patrickandreia2505@gmail.com
- **LinkedIn:** [patrick-almeida](https://www.linkedin.com/in/patrick-almeida-64b897237/)
- **GitHub:** [@PatrickEN-dev](https://github.com/PatrickEN-dev)
- **WhatsApp:** +55 14 99133-6409
