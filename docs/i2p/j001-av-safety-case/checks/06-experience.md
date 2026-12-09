# Check 06: experience (G10, U0–U7)

- `python3 -I scripts/ui_gate.py --papyrus matrix contrast tokens` (run from the factory template with `--root .`): matrix pass, contrast pass, tokens pass, exit 0 (2026-12-09).
- Every journey J-1..J-8 has a task flow with a success condition (`docs/ui/01-discovery/flows.md`). Routes and flows map both ways (`02-ia/routes.csv`).
- The direction ADR is 0019, accepted by the operator. The component base is ADR 0020, accepted.
- Every one of the 130 matrix cells is named in a screen-ticket test (tasks.md, "Matrix cell coverage").
- Open: the living-mark library (papyrus-home#42); a static-Crown fallback is recorded in ADR 0020.
- sloplint is not installed. The U3 renders had a manual unslop pass and axe found 0 violations.
