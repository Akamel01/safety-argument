# Design system: AV safety case

Direction: C, outline-first (ADR 0019). Component base: shadcn/ui on Radix (ADR 0020, proposed). Tokens: `tokens/*.tokens.json`, W3C DTCG 2025.10. Papyrus identity is fixed: Crown, eight living-mark states, brand tokens from papyrus-home `public/brand/tokens.css`.

## Principles
1. The outline is the product. Structure (including deliberate gaps) shows before detail.
2. Status is a word plus an icon plus a colour, never colour alone.
3. Numbers are monospace, tabular, and always carry a unit or a label.
4. Dark glass is the default; light is derived (inferred: system.md defines no light mode).
5. No new animation. Transitions only on hover, focus and state change, from the duration tokens.

## Token layers
| Layer | Files | Holds |
|---|---|---|
| Primitive | `primitive.tokens.json` | Raw values: brand colours (copied from tokens.css), lapis, paper, status hues, spacing, radius, font, duration, easing, z, breakpoints |
| Semantic | `semantic.tokens.json` (non-colour), `semantic.light.tokens.json`, `semantic.dark.tokens.json` | Roles: `color.bg.page`, `color.text.primary`, `color.status.supported` ... Same paths in light and dark |
| Component | `component.tokens.json`, `component.light.tokens.json`, `component.dark.tokens.json` | `color.button.primary-bg`, `card.radius`, `tree.indent` ... aliases of semantic and primitive tokens |

Rules: components read component or semantic tokens only; raw hex, rgb(), font-family and cubic-bezier appear nowhere outside token files (gate `ui_gate.py tokens`). File naming matters to the gate: `*dark*` is dark mode, `*light*` is light mode, others are shared.

## Colour
| Role | Dark | Light |
|---|---|---|
| Page | `#070b0d` (pa-bg) | `#f3f1ea` (inferred, ADR 0019) |
| Text | `#e8f1f0` (pa-ink) | `#14181f` |
| Secondary text | `#a3b6b4` (pa-mute) | `#475062` |
| Accent (lapis) | `#9db8ff`, ink `#0a1230` | `#213f9a`, ink white |
| Supported | `#7fd39a` (pa-ok) | `#1d6a38` |
| Unsupported | `#f0b45a` (pa-warn) | `#855000` |
| Defeated | `#f07a6a` (pa-danger) | `#a3321f` |
| Undeveloped | secondary text | secondary text |
| Too close to call | `#d3b8f2` (inferred) | `#6a3fa0` (inferred) |

The Papyrus gold accent is not used for UI; it stays in the Crown only. Glass cards are `color.bg.glass` over the page; contrast is measured against the solid stand-in `color.bg.raised`. Every pair is in `contrast-pairs.csv` and checked in both modes.

## Type
Headings: Source Serif 4, 500 (ADR 0019, long-form reading rule in system.md D3). Body and UI: Hanken Grotesk 400/500/600, 16 px base. Numbers and ids: Geist Mono, `font-variant-numeric: tabular-nums`. Fonts are self-hosted in production (the U3 render used Google Fonts).

| Token | px | Use |
|---|---|---|
| size.xl | 40 | H1 at 1280 (28 at 375: size.lg) |
| size.lg | 28 | H1 at 375, H2 on long pages |
| size.md | 20 | H2, claim text in the detail panel |
| size.lead | 17 | Results line |
| size.base | 16 | Body |
| size.sm | 14 | Table cells, captions, source notes |
| size.xs | 12 | Tags, row labels (never below 12) |

Measure for prose: 720 px (`size.measure`). Line height 1.15 for headings, 1.5 for body.

## Space, shape, depth
4 px base scale (`space.1` to `space.20`). Page gutter 16 px at 375, 32 px at 1280. Content max width 1280 (`breakpoint.max-content`). Radius: card 20, input 12, pill 999, tag 3. Cards are glass: `color.bg.glass`, 1 px border, 18 px blur; the blur is dropped under `prefers-reduced-transparency` and on the print view. Shadow only in dark mode.

## Layout and breakpoints
Phone below 720 (`nav-switch`): bottom bar of 5 items, content one column. 768 tablet: top pill nav, one column, wider measure. 1280 desktop: home is two columns (lead 5/12, outline 7/12), claim page is two columns (content, sticky outline of the branch). Supported range 320 to 1440; nothing scrolls horizontally at 320.

## Motion
`duration.fast` (120 ms) for hover and focus, `duration.base` (200 ms) for open and close of a branch, `easing.standard`. Nothing loops except the living-mark states, which come from the papyrus-home brand library and are never redrawn. `prefers-reduced-motion` removes the transitions and shows the living-mark states' static frame. No `transition: all`.

## Focus
`color.focus.ring`, 3 px outline, 3 px offset, on every interactive element, visible against both modes (3:1 checked). Skip link first in tab order.

## Targets
24 px minimum (WCAG 2.2), 44 px on phone (`size.target.phone`). Tree rows and table links meet 44 px at 375 by padding, not by font size.

## Icons
Lucide, 1.5 px stroke, 16 px next to text, 20 px alone. Status icons: supported = circle-check, unsupported = circle-alert, defeated = circle-x, undeveloped = circle-dashed, too-close-to-call = circle-ellipsis (inferred, matches the U3 render's pattern of distinct shapes). The Crown is imported from `public/brand/`, never redrawn.

## Living mark
Eight states, from papyrus-home: idle, loading, thinking, reading, searching, waiting, developing, done. Used only for run progress and loading (see `components.md`, LivingMarkStatus, and `05-screens/matrix.csv`, column `living_mark`). No custom spinner.

## Content rules
UI text lives only in `web/copy/*.ts` (AC-13: no digits outside the allowed tokens). Terms from CONTEXT.md; banned synonyms in `02-ia/voice.md`.

## Long content (every screen)
Claim and element ids never truncate. Body text clamps at 6 lines with Show more. Any list or table over 20 rows shows the first 20 with Show all. Any table wider than the viewport sits in a focusable, labelled scroll region with a scroll hint. The theme follows `prefers-color-scheme` only: no toggle, nothing stored.

## Inferred choices (not in any input)
Light-mode palette; the too-close-to-call colour and icon; the `night.900` solid glass stand-in; `breakpoint.nav-switch` 720 (from the U3 render's media query); icon picks.
