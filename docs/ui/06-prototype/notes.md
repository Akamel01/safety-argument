# U6 prototype: friction notes

Ticket 01, PR #52. Built by the builder agent, driven by the Playwright flows at 375x667 and 1280x800 (all journeys complete within their optimal step counts) plus screenshots of home in `shots/`. T018 is a one-pass click-through; the operator should repeat it by eye. Each item below becomes a fix on a later screen ticket or a note on `docs/ui/05-screens/<screen>.md`.

## Findings

1. **Home first screen at 375 is tight.** It passes J-2 only with compact spacing (h1 28 px, 8 px gaps); the "Argument outline" heading sits under the 56 px BottomNav. Any extra line (a long run id, a second notice) pushes the disclaimer or the CTA below the fold. Screen `home.md`: budget the first viewport in the layout section, and cap the what-it-is line.
2. **Standards sits under More on a phone.** J-8 counts "choose Standards (More on a phone)" as one step; it is two taps. Either count it as 3 steps for phones in `flows.md` or put Standards in the BottomNav and move Methodology to More.
3. **Owner has no TopNav slot.** TopNav has the six public items; the owner page is reachable only from the footer link "Owner sign-in" (and under More on a phone). `navigation.md` should say where the R2 owner link lives.
4. **Threshold cannot be set by clicks only.** J-5.2 "set the threshold to 0.99" is typing in the real form. The prototype uses three presets so the test stays click-only. The owner-panel ticket needs a `fill` test for the numeric field and a decision on presets versus a free field (see `owner-panel.md`).
5. **The two-column DataRow wraps at 1280.** In the home outline the 5-column row (outcome, events, observed, benchmark, status) wraps the outcome name and the status plus its fixture chip to two lines. Widen the outline column or drop the benchmark label text to the header (`components.md`, DataRow).
6. **Disclaimer appears twice on home** (lead and footer). Fine for the first screen; consider hiding the footer copy on home or keep both on purpose and say so in `home.md`.
7. **Branch collapse default differs by page.** Home shows the developed branch open, Argument shows it closed, CAE open (so a selected claim is in view). A reader may find this inconsistent; decide one rule in `argument-gsn.md`.
8. **Residual-doubt link is per branch, not per claim.** J-1.6 lands on the in-service branch list, not on the doubts that touch the claim just read. Consider anchoring to the claim's own defeaters.
9. **N/A cells are silent.** An N/A `?state=` falls back to ideal with no hint. Public `signed-out` is also identical to ideal. Good for the matrix test, but reviewers of the switch cannot tell a real cell from a fallback except by `data-cell`; the switch panel lists only real states.
10. **`extreme-content` is shallow.** Every screen with that cell now renders one long-string paragraph and the test checks it and that the page does not scroll sideways, but it does not stretch real fields (40-character titles, 100 runs, 40 defeaters). The screen tickets must build the real extreme fixtures.
11. **Palette divergence.** Direction C uses its own lapis accent (`#213f9a` light, `#9db8ff` dark); the vendored Papyrus `tokens.css` accent is amber (`#e2a93b`). The prototype takes colour from direction C and type and shape from the Papyrus tokens, so the Crown (amber) sits beside a blue accent. Operator call: accent colour (taste).
12. **Fonts are not loaded.** The tokens name Manrope, Hanken Grotesk, Source Serif 4 and Geist Mono; the prototype loads none (no external requests), so it renders with the system fallbacks. Self-hosting is a screen-ticket task.

## Build friction

- Static export needs `trailingSlash: true` so `/argument/` resolves on any static host and in the test server; links and tests use the trailing slash.
- `build` is a plain `next build`; `build:proto` sets `NEXT_PUBLIC_STATE_SWITCH=1` and the gate uses it for the Playwright run (TODO T077: switch back when the screen tickets replace the fixtures). `next.config.ts` always defines the flag, so a plain build folds the switch away; the gate step `plain-build` fails if `web/out` still contains "Prototype states for".
- The Ticket 00 stub page moved to `/skeleton/` so its assemble-to-build e2e test still runs.
- The Playwright port is `PW_PORT` (default 3100). Parallel worktrees on one machine share port 3100 and kill or reuse each other's server; one gate run lost its server mid-run for this reason.
- The suite is 6 projects x about 140 tests; it took about 22 minutes on a loaded Mac. Consider running matrix cells in chromium only and flows in all engines.
- No Tailwind or shadcn yet (ADR 0020 names them; ticket 05 adds them). The prototype uses plain CSS from the direction C render, so class names will not carry over.
- Matrix test and `lib/cells.ts` each carry a small CSV parser (no library). If a third consumer appears, share one.
- Fixtures carry no real citation: sources are "fixture (placeholder)" with no URL, so no real link sits next to a made-up number. The claim page therefore cannot yet show the source-link affordance; the claim screen ticket adds real sources with real values.
- Journey tests count real gotos and click events (reads are subtracted from the optimal step count). On a phone J-8 gets one extra tap for More, stated in the test.
