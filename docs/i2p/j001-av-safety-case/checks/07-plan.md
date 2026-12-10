# Check 07: plan (spec-kit tasks)

- `specs/001-av-safety-case/tasks.md`: 44 tickets and 199 tasks; FR-001..063 and SC-001..016 are 100% covered, and the `Satisfies:` lines match the coverage table.
- Checklists are complete: requirements 43/43, security 40/40, ux 38/38, standards 32/32 (13 waivers with reasons).
- `/speckit-analyze` ran twice, each time by a fresh reviewer:
  - run 1: 0 CRITICAL / 7 HIGH;
  - run 2: 0 CRITICAL / 2 HIGH.
  All findings are fixed (`analysis.md`).
- `scripts/check_ac_migration.py`: OK, 47 AC ids.
- Issues filed with `scripts/file_tickets.py`: Akamel01/safety-argument#1–#44, where ticket NN is issue NN+1. The map is in `specs/001-av-safety-case/issues.json`.
