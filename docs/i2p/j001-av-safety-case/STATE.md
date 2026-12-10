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

## Budgets

Redo cycles: 0/2    Challenge rounds: 1/2    Architecture passes this milestone: 0/1

## Waiting on operator

- Cross-job: papyrus-home#42 (living-mark library). Until it ships, the status component uses the static Crown and a text state (ADR 0020). Not blocking R1.

- Register for the UL 4600 Ed. 3 Digital View and verify the clause numbers in `x-std` rows (ADR 0022): https://www.shopulstandards.com/ProductDetail.aspx?productid=UL4600. Blocking: removing the `TOC` labels before R1.
- Check the ISO 21448 clause rows against your copy; ISO 26262-2 if you obtain it.

- Supabase settings: enable ES256 signing keys; register the OAuth app (ADR 0017): https://github.com/Akamel01/papyrus-home/issues/91. Blocking: R2.

- Line-by-line review of the claims text and stats code, about 3 h. Blocking: stage 11 ownership metric.

## Provisional decisions (made in operator's absence)

- none

## Metrics

First-pass approvals: 0/0    Rework rounds: 0    Operator interventions: 0    Escaped defects: 0    Opened to verified: n/a
