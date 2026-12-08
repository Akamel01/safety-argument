# CSP for the static export: hashes of the inline scripts, computed after the build

Next.js static exports contain inline bootstrap scripts, and nonces need a server (research/10). After `next build`, a script computes the sha256 of every inline script in `out/` and writes `script-src 'self' 'sha256-…'` into the Workers static-assets `_headers` file, per route if needed to stay under its 2,000-character line limit. A gate test fails if any page has an inline script without a matching hash. If the hash list cannot fit, the fallback is `'unsafe-inline'` for guest pages only, recorded as a residual risk; owner pages keep the strict policy.

Why: the owner's token lives in the page (ADR 0017), so script injection is the main threat, and a strict `script-src` is the control that matters.

Considered options: `experimental.sri` (undocumented for inline scripts; it may replace this decision if a spike proves it works), and `'unsafe-inline'` everywhere.

Status: accepted by the operator, 2026-12-08.
