# Self-hosted fonts

The three fonts are SIL Open Font License 1.1 (licence texts alongside). Latin subset, variable weight, copied unchanged from npm:

- `hanken-grotesk-latin-wght-normal.woff2` from `@fontsource-variable/hanken-grotesk@5.3.1`
- `geist-mono-latin-wght-normal.woff2` from `@fontsource-variable/geist-mono@5.3.1` (ids, numbers, `--font-family-mono`)
- `source-serif-4-latin-wght-normal.woff2` from `@fontsource-variable/source-serif-4@5.3.2`

Served from this origin so the CSP needs no font host (ADR 0018). Manrope (named in the Papyrus tokens) is not loaded: headings use Source Serif 4 (ADR 0019). The system monospace stays as the fallback after Geist Mono in `--font-family-mono`.
