# Factory config: safety-argument

Read by every idea-to-production stage. Change it only through a job, with the date and the reason.

## Basics
- Repo: Akamel01/safety-argument (public since 2026-12-08, by operator choice: portfolio) · Tracker: GitHub Issues · Default branch: main
- Stack: pending: stage 04 (expected: Python for the argument model, validator and stats; a web viewer; FastAPI on the box)
- Papyrus project: yes

## Gate
- Command: `pending: ticket 0` (`scripts/gate.sh fast|full`)
- CI path: the orchestrator runs `scripts/gate.sh` on the box (Actions billing-blocked; box-ci does not cover this repo yet). Public repos get free Actions minutes, so try Actions first at ticket 0.
- Branch protection: pending: ticket 0 (public repo, so it is available)

## Environments and deploy
| Environment | URL | How it deploys | Who triggers |
|---|---|---|---|
| preview | pending: stage 04 (build served on the box) | pending: stage 04 | orchestrator |
| production | pending: stage 04 (e.g. safety-argument.papyrus-ai.net) | pending: stage 04 | orchestrator after release gates |

Rollback: pending: stage 04 · Error tracking: none: ticket it · Health endpoint: pending: stage 04

## Risk
- T2 paths: pending: stage 04 (auth, API write endpoints, deploy config, `.github/`)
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
- pending: operator yes (2026-12-08). Staged as `.claude/settings.json.proposed`; `.claude/protected-paths` and hooks installed, hook self-tests pass.

## Bootstrap
- 2026-12-08 · evidence: gate pending ticket 0 · dashboard ran: yes ("1 jobs, 1 need the operator")
