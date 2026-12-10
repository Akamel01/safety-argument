<!--
Sync Impact Report
Version change: template -> 1.0.0 (first ratification)
Added: principles I-IX, Operating Constraints, Workflow, Governance
Templates checked: spec-template, plan-template (Constitution Check), tasks-template (tests first): consistent
Follow-up: scripts/gate.sh does not exist yet (ticket 0); until then the gate commands in docs/i2p/FACTORY.md are "pending"
-->
# safety-argument Constitution

An illustrative AV safety case on public data. These principles bind every spec, plan, task and pull request. Each one names the check that proves it.

## Core Principles

### I. Honest Numbers (NON-NEGOTIABLE)
Every number shown or stored has a cited primary source (citation, locator, URL) or a run id. Structural counts computed from the case (m|n, coverage) need neither. The case is illustrative: it is not any company's safety case, shows no company logos, and every page says so (ADR 0001). Waymo hub CSVs and paywalled standard text are never committed (ADR 0006).
Test: the build exits non-zero when an input value lacks a `source` or a model output lacks a `run_id`; the copy scan finds no digit outside the allowed tokens; a repo scan finds no hub CSV; the home page e2e finds the disclaimer text.

### II. Well-Formed Argument
The case file passes every well-formedness gate before anything else runs: JSON Schema, GSN v3 link rules (Table 1:2-2), no unsupported claim that is not marked undeveloped, no orphan, no cycle, exactly one root, and zero `gsn2x` errors. Defeaters live in `defeaters.yaml`, not in `case.yaml` (ADR 0016); our own keys use the `x-` prefix (ADR 0014).
Test: `safetycase check <ref>` exits 0 on the shipped case and non-zero, naming the element, on one malformed fixture per rule.

### III. Claim Status Rule and Model Ownership
Claim status follows ADR 0009 exactly: three values, `defeated` > `unsupported` > `supported`; an `open` defeater caps a claim at `unsupported`; undeveloped means `unsupported`. Probabilities appear only on quantitative leaf claims and are never aggregated up the tree (ADR 0004). The operator owns the claims text, the acceptance criterion and the statistics model (`docs/model-spec.md`, ADR 0005). Any change to those needs the operator's recorded yes before merge; an agent never decides them.
Test: one fixture per rule line; the snapshot schema forbids a probability, score or confidence field on non-leaf claims; a PR that touches `case.yaml` claim text, an acceptance criterion or `safetycase/model/` carries the operator's approval reference, or review blocks it.

### IV. Standards Traceability
Every GSN element, defeater and SPI carries `x-std` references (ADR 0022). Each reference has a standard, a clause number, the official title, a relation (`addresses`, `partial`, `gap`) and a verification level (`P`, `OP`, `TOC`, `SECONDARY`). The site shows clause number and title only, never clause text from a paywalled standard. The words "conforms to" and "compliant with" never appear; the site states the trace is illustrative and not a conformance assessment.
Test: the build fails when an `x-std` id does not resolve in the catalogue or a row has no level; a text scan of `web/` and the snapshot finds no "conforms to" or "compliant with"; the Standards view is generated from the snapshot, so a test compares its rows with the `x-std` data.

### V. Test-First, Behind One Gate
Tests are written first and seen to fail before the code that makes them pass. Tests sit at three seams only: S1 the build command, S2 the API HTTP boundary, S3 browser e2e on the built site. No tests of private helpers. The gate is `scripts/gate.sh fast|full|slow`; no PR merges red or without a green gate run. Before every build wave, `/speckit-analyze` reports no CRITICAL finding (ADR 0021).
Test: each ticket records a red run before its green run; CI runs `scripts/gate.sh full`; the box runs `slow`.

### VI. Security and Privacy
Writes are owner-only: the API verifies ES256 JWTs against the Papyrus JWKS and treats `sub == OWNER_SUB` as the only role beyond guest (ADR 0007, 0012, 0017). Guests never reach the API. No secret is committed or shipped in the client bundle. Guest pages set no cookies. The static export carries a hash-based CSP (ADR 0018). Nothing is stored beyond the owner's account id.
Test: auth cases for none, expired, bad signature, wrong `iss`, wrong `aud` and bad `alg` return 401; a valid non-owner returns 403; gitleaks reports zero findings on the repo and on `web/out`; e2e asserts no `Set-Cookie` on guest pages and no API request from guest journeys.

### VII. Papyrus Identity
The site uses the Crown logo and the existing living-mark states (idle, loading, thinking, reading, searching, waiting, developing, done). A spinner or status icon shows the nearest existing state. No new animation is created unless the operator asks. No AI wording appears in product copy.
Test: `ui_gate.py --papyrus matrix contrast tokens` exits 0; each loading state in `docs/ui/05-screens/matrix.csv` names one of the eight states; review rejects any new keyframe or custom spinner.

### VIII. Accessibility and Performance
WCAG 2.2 AA on every public page. Lab budgets on public pages (Lighthouse mobile preset, median of 3): LCP <= 2.0 s, TBT <= 200 ms, CLS <= 0.1. A model run finishes in <= 120 s on the box.
Test: axe reports zero serious or critical violations at 375x667 and 1280x800; Lighthouse CI in the full gate; a keyboard and screen-reader pass at stage 11; an S2 test asserts run time.

### IX. Reproducible Runs
A run is pinned to one git ref and identified by content hash (ADR 0014, 0015). Publishing reuses stored results and never re-runs a run: the R1 release script creates the run once at the tag commit and then publishes it (FR-063). The same parameters, seed and lockfile on the same host give byte-identical results; across hosts results agree within MCSE, and the site says so.
Test: two runs with the same parameters emit identical bytes; a repeated request returns the existing run id.

## Operating Constraints
- Stack: Python 3.12 with uv (`safetycase`), PyMC, FastAPI, SQLite; Next.js static export with TypeScript; Playwright and Lighthouse CI (ADR 0010).
- The Mac is not a compute node: no model runs on it. Model runs and `slow` tests run on the box. Check `df -h /` before heavy jobs; hold when under 10 GB is free. Never touch `sme-*` or `arch-*` docker volumes or images.
- Secrets live in the macOS Keychain and are read inside a command, never printed or committed.
- Work is delegated as GitHub tickets to opencode (box first). Claude owns quality, reviews and merges when CI is green and the review is clean. No merge of a red or unreviewed PR. Merge is not deploy.
- Paid services are out of scope. Public data only.

## Development Workflow
Spec-driven with spec-kit v1.4.9 (ADR 0021): `specs/001-av-safety-case/` is the source of truth. Define uses `/speckit-specify` and `/speckit-clarify`; architect uses `/speckit-plan`; challenge adds `/speckit-checklist` and `/speckit-analyze`; plan uses `/speckit-tasks`. Each task group becomes a GitHub issue with a "Why" section. `/speckit-implement` is not run wholesale. Every AC-n keeps its id as `(was AC-n)` on the FR or SC it became; `scripts/check_ac_migration.py` guards this.

## Governance
This constitution outranks other practice in this repo. Amend it by a pull request that states the change, the reason and the checks affected, with the operator's recorded approval. Version rules: MAJOR for removing or redefining a principle, MINOR for adding a principle or section, PATCH for wording. Every plan carries a Constitution Check against this file; a violation needs a row in Complexity Tracking with the operator's yes. ADRs record the decisions behind each principle; where two sources conflict, the higher-numbered ADR wins and the conflict is listed in `specs/001-av-safety-case/research.md`.

**Version**: 1.0.0 | **Ratified**: 2026-12-08 | **Last Amended**: 2026-12-08
