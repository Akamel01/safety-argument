---
id: J001
title: AV safety case (structured safety argument)
lane: product
size: L
risk: T2
stage: 08-build
status: active
opened: 2026-12-02
destination: Public viewer of an illustrative GSN/CAE AV safety case live on papyrus-ai.net (guests read-only; owner control panel behind the Papyrus account), with the collision-rate branch backed by a reproducible hierarchical Bayesian run on public data, all gates green and journeys passing.
---
# J001 AV safety case: factory state

Source: operator brief, 2026-12-02 (via parent session)    Map: `specs/001-av-safety-case/tasks.md`
Gate: pending: ticket 0    Tracker: issues #1–#44 (ticket NN = issue NN+1), label `spec:001`
Repo: https://github.com/Akamel01/safety-argument (public since 2026-12-08, Q7)

## Stage log

| Stage | Exit met | Evidence (command + exit code, test name, path or link) |
|---|---|---|
| 05 research (ran early) | 2026-12-02 | `research/01..05-*.md`, commit 07c59fd; the blind challenge fan-out at stage 05 still runs |
| 00 bootstrap | 2026-12-08 | `docs/i2p/FACTORY.md`; guardrails installed (operator yes); gate pending ticket 0; dashboard ran |
| 01 intake | 2026-12-08 | this file |
| 02 discover | 2026-12-08, accepted by operator | grilling Q1–Q22 answered; `decision.md`, `CONTEXT.md`, `docs/adr/0001-0008` |
| 03 define | 2026-12-08 | `spec.md` (AC-1..47), holdout J-1..J-7 plus probes outside the repo, `checks/03-define.md` |
| 04 architect | 2026-12-08 | `plan.md`, ADRs 0009–0014, `checks/04-architect.md` |
| 05 challenge | 2026-12-08, operator answered T7/T10/T11 + ADRs | `challenge.md` T1–T21, `egm/*`, research 06–11, ADRs 0015–0018, `docs/model-spec.md` draft |
| 06 experience | 2026-12-09 | `checks/06-experience.md`; ADR 0019, 0020 |
| 07 plan | 2026-12-09 | spec-kit migration (ADR 0021), `checks/07-plan.md`, issues #1–#44 |

## Tickets

| Ticket | Risk | Lead | Attempts | Red-first | Gate | Review rounds | Approval | PR | State |
|---|---|---|---|---|---|---|---|---|---|
| 00 | T2 | sonnet | 1 | yes | green | 1 | orchestrator | #46 | merged |
| 01 | T2 | sonnet | 2 | yes | green | 1 | orchestrator | #52 | merged |
| 02 | T1 | sonnet | 1 | yes | green | 1 (T023) | orchestrator | #48 | merged |
| 03 | T1 | sonnet | 1 | yes | green | 1 | orchestrator | #55 | merged |
| 04 | T2 | orchestrator | 1 | n/a | green | 1 | independent | #57 | merged (Lighthouse deferred to T124) |
| 05 | T1 | sonnet | 1 | yes | green | 1 | orchestrator | #59 | merged |
| 06 | T1 | sonnet | 1 | yes | green | 1 | orchestrator | #63 | merged |
| 07 | T1 | sonnet | 1 | yes | green | 1 | orchestrator | #62 | merged |
| 08 | T1 | sonnet | 1 | yes | green | 1 | orchestrator | #53 | merged |
| 09 | T1 | sonnet | 1 | yes | green | 1 | waiting T054 | #60 | waiting on operator |
| 10 | T1 | sonnet | 1 | yes | green | 1 | orchestrator | #49 | merged |
| 11 | T1 | sonnet | 1 | yes | green | 0 | operator (T063) | #50 | merged |
| 12 | T1 | sonnet | 1 | yes | slow red (runtime) | 1 | waiting | #58 | waiting on operator |
| 13 | T1 | sonnet | 1 | yes | green | 1 | orchestrator | #54 | merged |
| 14 | T1 | sonnet | 1 | yes | green | 1 | waiting model review | #56 | waiting on operator |

## Budgets

Redo cycles: 0/2    Challenge rounds: 1/2    Architecture passes this milestone: 0/1

## Waiting on operator

- **#60, ticket 09 (T054):** approve the claim text, the criterion wording and the defeater statuses and reasons. Sheet: `approvals/T054-case-text.md`. Open wording choices: 2, 4, 5, 7, 8. Blocking: ticket 15 and everything after it.
- **#56, ticket 14:** line-by-line review of `safetycase/model/miles.py` (review guide in the PR). Blocking: ticket 15.
- **#58, ticket 12:** three runtime decisions, posted on the PR: compiler backend (install g++ on the box with apt, which needs root; or NUMBA; or a container); the 5-spread airbag@0.1 diagnostics rule; starting at target_accept 0.99. Blocking: T066, T067 and ticket 15.
- **microcopy.csv:** may Claude add `data.*`, `argview.*` rows? Until then the labels live in hand-written `web/copy/data.ts` and `argview.ts`, which the copy-scan covers.
- **papyrus-home#92:** the project card, after R1 is live. The papyrus-home session needs workspace trust before it can take messages.

- Cross-job: papyrus-home#42 (living-mark library). Until it ships, the status component uses the static Crown and a text state (ADR 0020). Not blocking R1.

- Register for the UL 4600 Ed. 3 Digital View and verify the clause numbers in `x-std` rows (ADR 0022): https://www.shopulstandards.com/ProductDetail.aspx?productid=UL4600. Blocking: removing the `TOC` labels before R1.
- Check the ISO 21448 clause rows against your copy; ISO 26262-2 if you obtain it.

- Supabase settings: enable ES256 signing keys; register the OAuth app (ADR 0017): https://github.com/Akamel01/papyrus-home/issues/91. Blocking: R2.

- Line-by-line review of the claims text and stats code, about 3 h. Blocking: stage 11 ownership metric.

## Provisional decisions (made in operator's absence)

- Ticket 04: Lighthouse step deferred to T124 (no pinned @lhci/cli). Roll back: swap the placeholder for `npx lhci autorun`.
- ADR 0020 addendum: primitives are plain React, and Radix is used only where native HTML falls short (#61).
- Ticket 09: T197 (stripped gsn2x export) not built, because T199 showed gsn2x accepts structured x- values.
- Default seed 20261208 (model-spec.md, #49).

## Metrics

First-pass approvals: 0/0    Rework rounds: 0    Operator interventions: 0    Escaped defects: 0    Opened to verified: n/a
