# U3 directions: home page (`/`)

Same screen, same content (AC-28 headline, developed-branch line, illustrative-case line, 3 cities x 3 outcomes from Kusano 2025 Table 3 and Table 4, navigation from `02-ia/navigation.md`, the Crown). Static HTML in `A-*/`, `B-*/`, `C-*/`; shots in `shots/` (1280x800 and 375x812, dark and light, full page); picker: `index.html`.

Real numbers: events, miles, benchmark (Kusano T4/A4). "Observed" = events / miles (matches Kusano's ADS column). Not real yet and tagged `fixture`: claim status per cell, the results line (6 of 9 / 3 / 0 is the spec's example, AC-28), top-claim status, published run id. No posterior value is shown.

Theme: system.md D1 is dark-only and defines no light token set (it says to "keep the light token set in tokens.css", but `tokens.css` has none). Light here is derived: papyrus-cream or cool-neutral backgrounds, near-black ink, accent darkened for AA. Dark follows `--pa-*` neutrals unchanged; only `--pa-accent` varies per direction. Crown paths are the unmodified `mark.svg` paths, stroke follows the accent. Fonts: Source Serif 4 (headings), Hanken Grotesk (body), Geist Mono (numerals, B and C) as specified; Manrope (`--pa-font-display` in tokens.css) is not used because the brief names Source Serif 4. Living-mark states are not used on this screen (nothing is loading).

## A. Long read
- Intent: the recruiter reads one sentence and believes it; the headline is the page.
- Differs: single 44rem column, serif display 56px / 34px, open spacing, hairline rules, 2px corners, flat rows not cards. Accent: brand gold (dark), deep ochre (light).
- Cost: the 9 claims sit below the fold on both viewports; most scrolling.

## B. Ledger
- Intent: the interviewer scans all nine cells and their evidence in one view.
- Differs: 14px base, mono numerals, 3px corners, three city panels side by side plus a side rail (call to action, sources), 48px bar. Accent: teal.
- Cost: densest; at 375 it stacks to a long list, headline strip still first.

## C. Outline first
- Intent: show the argument shape (top claim, strategy, four branches, three undeveloped) before the numbers.
- Differs: asymmetric split with sticky headline, tree with connector lines, glass cards at 20px radius and pill nav (brand D5 shape), dashed nodes for undeveloped branches. Accent: lapis / periwinkle.
- Cost: needs a tree component; the numbers are nested two levels down.

| Axis | A | B | C |
|---|---|---|---|
| Type scale | large editorial | small, mono numerals | medium, mono numerals |
| Palette accent | gold / ochre | teal | lapis |
| Density | low | high | medium |
| Layout | single column | grid plus rail | split with tree |
| Shape | 2px, rules | 3px, panels | 20px, pills |

## Checks
- sloplint: not installed (`sloplint` not on PATH; the unslop plugin ships no `--render` tool, only `snapshot.mjs`). Substitute: manual pass over unslop `references/signs.md` on all 12 renders. Result: 0 signs found (no gradients, glows, blobs, gradient text, emoji, uppercase tracked labels, weight 800+, pill badges above the headline, fake stats; one CTA per page; sentence-case labels). Not the real tool, so treat as PASS (manual), not PASS (tool).
- axe-core 4 (wcag2a, wcag2aa, wcag22aa, best-practice) on all 12 renders: 0 violations.
- Token contrast (computed): body, muted and status text at least 5.8:1 on every surface; accent button text at least 6.9:1. Focus ring 3px accent, skip link, landmarks (header, nav, main, aside, footer).
- No horizontal scroll at 375 or 1280. Phone: 5-item bottom bar (Home, Argument, Confidence, Methodology, More), 48px+ targets. Owner is absent (R1). Cell tables use grid on phone with explicit ARIA roles.
- Fonts load from Google Fonts for the mock only; production must self-host them (AC-34, guests request only same-origin assets).

## Recommendation
**C, Outline first**, with B's per-cell number format (events, observed, benchmark) kept. Reason: the case's selling point is the argument, and honest gaps are the product principle: C shows "3 of 4 deliberately undeveloped" as the structure of the page, not only as a sentence, and the developed branch opens directly into the evidence. It serves both personas (headline first at 375, tree and numbers for the interviewer) and uses the brand's glass/pill shape language. Runner-up A if the build must stay minimal; B if interviewers turn out to want a pure data view.
