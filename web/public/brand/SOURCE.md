# Papyrus brand assets: source

- Repository: `Akamel01/papyrus-home`, path `public/brand/`
- Source commit: `75213bed62f371f1d8d6fda3b15380c39bdbe3a2` (last commit touching `public/brand/`, checked 2026-12-10)
- `mark.svg`: the Crown, copied unchanged. Never redrawn.
- `tokens.css`: the Papyrus brand tokens (`--pa-*`), copied unchanged. Kept as the vendored reference; the app reads `web/styles/tokens.css`, generated from the DTCG tokens, whose brand colours are copies of these values (ADR 0019 swaps the accent for lapis).

## Fallback in use (ADR 0020)

papyrus-home#42 (the identity library with the living-mark states) is still open: `public/brand/` holds only `mark.svg` and `tokens.css`. So this product uses the **static Crown** only. No living-mark state files are imported and no animation exists here. When #42 lands, re-copy `public/brand/`, update the commit above, and let `LivingMarkStatus` (ticket 05) take the state files.

`LivingMarkStatus` (`web/components/ui/LivingMarkStatus.tsx`, ticket 05) is that fallback in code: for each of the eight states (idle, loading, thinking, reading, searching, waiting, developing, done) it places the static `mark.svg` at `--status-mark-size` beside a text label from `microcopy.csv` (`common.mark.<state>`); the label is the `role="status"` live region. There is no animation, no `@keyframes` and no spinner in `web/` outside this folder; `web/tests/ui/no-new-animation.spec.ts` fails if one appears or if the variant list is not exactly the eight states.
