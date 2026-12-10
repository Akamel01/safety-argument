# Factory config: safety-argument

Read by every idea-to-production stage. Change it only through a job, with the date and the reason.

## Basics
- Repo: Akamel01/safety-argument (public since 2026-12-08, by operator choice: portfolio) · Tracker: GitHub Issues · Default branch: main
- Stack: Python 3.12 + uv (`safetycase`: case, inputs, model with PyMC, snapshot, FastAPI api); Next.js static export + TypeScript (`web/`); SQLite; Playwright, Lighthouse CI (ADR 0010)
- Papyrus project: yes

## Gate
- Command: `scripts/gate.sh fast|full|slow` (live since ticket 00, PR #46). `GATE_SKIP` is local only; CI refuses it.
- CI path: GitHub Actions `.github/workflows/gate.yml` runs `scripts/gate.sh full` on every PR (public repo, free minutes). The box runs `slow` (model) and preview.
- Branch protection: pending: ticket 0 (public repo, so it is available)

## Environments and deploy
| Environment | URL | How it deploys | Who triggers |
|---|---|---|---|
| preview | production build served on the box over Tailscale (`http://akamel-linux:<port>`) | `npm run build` in `web/`, served from the box; API in test mode with stand-in JWKS | orchestrator |
| production | https://safety-argument.papyrus-ai.net (web), https://safety-api.papyrus-ai.net (API) | web: Workers static assets, `wrangler deploy` from the publish job or `safetycase site publish`; API: compose service `safety_api` on the box behind tunnel `safety` | orchestrator after release gates; DNS record needs operator yes |

Rollback: `safetycase site rollback` (stored snapshot files); API: previous image tag + runs.db copy · Error tracking: none (failed runs keep `error`; publish history) · Health endpoint: `/v1/healthz`

## Risk
- T2 paths: `safetycase/api/`, `web/app/owner/`, `web/lib/auth`, `deploy/`, `web/wrangler.jsonc`, `.github/`, `scripts/gate.sh`, `safetycase/worker/`, `safetycase/site.py`, `scripts/release.sh`
- Autonomy level: A2 (operator default) · History: 2026-12-08, A2, bootstrap
- Extra escalation triggers for this repo: any change to a claim's text, an acceptance criterion or the stats model (the operator owns these, ADRs 0004–0005)

## Standing requirements (every ticket's Why section carries these)
- Every number shown traces to a cited primary source or a reproducible run.
- "Illustrative case on public data, not any company's safety case"; no company logos (ADR 0001).
- WCAG 2.2 AA; Papyrus identity rules (Crown, living-mark states, tokens from papyrus-home `public/brand/`).
- No AI in the product definition or copy (Papyrus brand rule).
- Never commit Waymo hub CSVs or paywalled standard text (ADR 0006).

## Operator gates known
- Papyrus OAuth client registration (papyrus-home job): open at stage 04.
- DNS subdomain on papyrus-ai.net (Keychain Cloudflare token; creating a record is allowed, deleting is not).
- Operator review of the claims text and stats code.

## Guardrails
- installed on 2026-12-08 after operator approval (hook self-tests pass).

## Bootstrap
- 2026-12-08 · evidence: gate pending ticket 0 · dashboard ran: yes ("1 jobs, 1 need the operator")
