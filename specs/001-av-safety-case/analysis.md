# Analysis 001, run 1 (2026-12-08): independent, read-only

Reviewer: a fresh-context subagent following `speckit-analyze`. The subagent was not allowed to write files, so the orchestrator saved this summary of its report.

Totals: 31 findings. CRITICAL 0, HIGH 7, MEDIUM 15, LOW 9.
Coverage: 77/77 FR and SC have at least one task (100%); 76/77 have an implementing, non-test task. Tasks: 190 in 44 tickets. No dependency cycles. ADRs 0015, 0016 and 0023 are followed.

## HIGH
| ID | Summary | Resolution |
|---|---|---|
| G1 | Ticket 12 (model validation and baseline) is a leaf; R1 is not blocked by it | Ticket 15 now depends on 11 and 12, and so do 28 and 29 |
| G2 | FR-059 has tests but no implementing task | Retry and `failed: diagnostics` tasks added |
| U1 | The snapshot contract lacks `meta.params` and a VRU section | Both added; the criterion renders from `meta.params` |
| U2 | R1 publish mechanics undefined: which run, where the gate result comes from, where the hash is recorded | Decided (see the fix log in tasks.md) |
| I1 | "3 of 4 undeveloped" conflicts with the evidenced monitoring SPI claim | Operator: monitoring stays undeveloped; SPIs become context |
| I2 | T107 and FR-051 use different wording for the UL 4600 numbering label | One string |
| A1 | Owner API validation covers numeric ranges only | Full validation rules added |

## MEDIUM and LOW
I3 structured `x-` keys wording; I4 clause-list rule and SPI location; U3 data-model ranges and state value lists; C1 test seams; C2 run-time parameter set; G3 defeater target check; G4 cores test and `n_lt1`; U4 draft diff source; I5 TopNav Standards item order; I6 R1/R2 split of SCs; A2 untraced operational numbers; A3 5-minute clock, SC-009 pass rule, "in view"; G5 unticked checklist items; T1 test ordering; P1 `[P]` overlap T003/T005; D1 duplicate SCs; I7 plan ADR range and research.md 0023; I8 coverage-table echoes and cell count; C3 red/green records and T2 paths; U5 `_headers` path; I9 Ticket 01 before 02; U6 task paths; U7 N/A cells; I10 command names.
All of these are resolved in fix round 3 (see git log). Analysis is re-run after the fixes.
