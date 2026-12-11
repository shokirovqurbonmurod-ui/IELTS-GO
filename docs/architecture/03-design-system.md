# 3. Design system

Original identity — inspired by the *qualities* of Apple (material, restraint), Linear (navigation), Duolingo (encouraging feedback) and Notion (content order), without copying any layout or branding.

## Tokens (`apps/web/src/app/globals.css`)
Semantic CSS variables switch between light/dark; Tailwind v4 exposes them as utilities (`bg-surface`, `text-ink-soft`, `border-line`, `text-brand`…).

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | #f4f6fb | #070a14 | page, with two soft blue/violet radial glows |
| `--surface` | white 72% | #13182a 62% | glass cards (`.glass` = blur 18px + saturate) |
| `--ink / --ink-soft / --ink-faint` | #0d1324 / #4a5370 / #8790a8 | #eef1fb / #a6aec6 / #6b7391 | text hierarchy |
| `--brand` | #4f6ef7 | #6d87ff | primary actions, focus |
| `--violet` | #8b5cf6 | #a78bfa | gradient partner, XP |
| success / warning / danger | #12a46b / #e08a00 / #e0364f | lighter variants | states |

* **Type:** Manrope (display, headings) + Inter (UI/body). Both include Cyrillic and Latin-Extended (Uzbek o‘/g‘).
* **Radius:** cards 20px, controls 12px, pills full.
* **Motion:** Motion (Framer Motion) — 450ms ease-out entrances, spring sidebar indicator; disabled under `prefers-reduced-motion`.
* **Accessibility:** visible focus rings, labelled inputs with `aria-describedby` errors, `role=progressbar` with values, colour never the only signal, ≥ 4.5:1 text contrast.

## Components (`apps/web/src/components/ui`)
`Button / LinkButton` (primary · secondary · ghost · danger, loading state) · `Card / CardHeader` · `Field` (label, hint, error, password reveal) · `ProgressBar` · `ProgressRing` · `Badge` · `EmptyState` · `Skeleton` · `Logo` · `Reveal` (motion) · `ComingSoon` (honest roadmap placeholder).

## Navigation
`components/shell/nav-config.ts` is the single source of truth: groups **Main · Learn · Practice · Exams · Account**. Desktop = floating glass sidebar; < 1024px = slide-over drawer (Esc/backdrop closes). Sections not yet built show their phase badge (`P2`…) and an honest placeholder page.
