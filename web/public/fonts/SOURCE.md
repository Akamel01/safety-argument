# Self-hosted fonts

Both fonts are SIL Open Font License 1.1 (licence texts alongside). Latin subset, variable weight, copied unchanged from npm:

- `hanken-grotesk-latin-wght-normal.woff2` from `@fontsource-variable/hanken-grotesk@5.3.1`
- `source-serif-4-latin-wght-normal.woff2` from `@fontsource-variable/source-serif-4@5.3.2`

Served from this origin so the CSP needs no font host (ADR 0018). Geist Mono and Manrope (named in the Papyrus tokens) are not loaded: ids and numbers use the system monospace fallback until a later ticket adds Geist Mono.
