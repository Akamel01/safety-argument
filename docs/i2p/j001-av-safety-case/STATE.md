---
id: J001
title: AV safety case (structured safety argument)
lane: product
size: L
risk: T2
stage: 02-discover
status: needs-operator
opened: 2026-12-02
destination: Public viewer of an illustrative GSN/CAE AV safety case live on papyrus-ai.net (guests read-only; owner control panel behind the Papyrus account), with the collision-rate branch backed by a reproducible hierarchical Bayesian run on public data, all gates green and journeys passing.
---
# J001 AV safety case: factory state

Source: operator brief, 2026-12-02 (via parent session)    Map: n/a (stage 07 plans tickets)
Gate: pending: ticket 0    Tracker parent: n/a yet
Repo: https://github.com/Akamel01/safety-argument (public since 2026-12-08, Q7)

## Stage log

| Stage | Exit met | Evidence (command + exit code, test name, path or link) |
|---|---|---|
| 05 research (ran early) | 2026-12-02 | `research/01..05-*.md`, commit 07c59fd; the blind challenge fan-out at stage 05 still runs |
| 00 bootstrap | pending | FACTORY.md and tracker docs written; guardrails await the operator's yes |
| 01 intake | 2026-12-08 | this file |
| 02 discover | pending operator acceptance | grilling Q1–Q22 answered; `decision.md`, `CONTEXT.md`, `docs/adr/0001-0008` |

## Tickets

| Ticket | Risk | Lead | Attempts | Red-first | Gate | Review rounds | Approval | PR | State |
|---|---|---|---|---|---|---|---|---|---|

## Budgets

Redo cycles: 0/2    Challenge rounds: 0/2    Architecture passes this milestone: 0/1

## Waiting on operator

- Accept `decision.md` (verdict go). Recommendation: accept. Blocking: stage 03.
- Install guardrails (`.claude/settings.json` deny rules plus hooks). Recommendation: yes. Blocking: stage 00 closure.
- Papyrus OAuth client for this app (papyrus-home job). Recommendation: open it at stage 04. Blocking: release.
- Line-by-line review of the claims text and stats code, about 3 h. Blocking: stage 11 ownership metric.

## Provisional decisions (made in operator's absence)

- none

## Metrics

First-pass approvals: 0/0    Rework rounds: 0    Operator interventions: 0    Escaped defects: 0    Opened to verified: n/a
