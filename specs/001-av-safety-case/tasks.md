---

description: "Task list for AV safety case (structured safety argument)"
---

# Tasks: AV safety case (structured safety argument)

**Input**: Design documents from `/specs/001-av-safety-case/` (spec.md, plan.md, data-model.md, contracts/, research.md, quickstart.md), `.specify/memory/constitution.md`, `docs/ui/`, `docs/model-spec.md`, `docs/i2p/FACTORY.md`, `docs/adr/`.

**Prerequisites**: plan.md and spec.md (both present). Generated 2026-12-08 by `/speckit-tasks` with the factory's stage 07 and stage 06 U7 rules.

**Tests**: Requested (Constitution V: tests first, seen to fail; three seams only: S1 build command, S2 API HTTP boundary, S3 browser e2e). Each ticket's test tasks come before its implementation tasks. A story-level e2e that needs a later screen is written first as `test.fixme` and un-skipped by the last ticket of that story, so CI stays green.

**Organization**: tasks grouped by user story; phases follow the factory order: walking skeleton (ticket 0), snapshot schema contract, UI foundations (shell and theme, primitives, patterns), P1 (US1, US2), P2 (US3, US4), Standards view (US5), R1 hardening, then P3 / R2 (US8, US6, US7), R2 hardening, the cross-job ticket, and R3 as a deferred phase with no tasks.

## Format: `- [ ] T### [P?] [US#?] Description with file path. Satisfies: FR/SC ids`

- **[P]**: touches files disjoint from every other task in its ticket, so it can run in parallel.
- **[US#]**: user story; absent in Setup, Foundational, hardening, cross-job phases.
- Each ticket heading `### Ticket NN: <title>` becomes one GitHub issue (at most about one day of work). A ticket's `Why:` carries FACTORY's standing requirements: every number traces to a cited source or a run; "illustrative case on public data, not any company's safety case" with no company logos; WCAG 2.2 AA and the Papyrus identity rules; no AI in product copy; never commit Waymo hub CSVs or paywalled standard text.
- **Risk tier**: T2 for tickets touching `safetycase/api/`, `web/app/owner/`, `web/lib/auth`, `deploy/`, `web/wrangler.jsonc`, `.github/`, `scripts/gate.sh` (FACTORY.md); otherwise T1. Changes to a claim's text, an acceptance criterion or the stats model also need the operator's recorded yes (FACTORY escalation).
- "Operator gate" tasks wait for the operator; the rest of the ticket proceeds.
- UI tickets follow stage 06 U7: tokens only from `docs/ui/04-system/tokens/`, components only from `docs/ui/04-system/components.md`, copy keys from `docs/ui/02-ia/microcopy.csv`, no new animation, no new libraries, no token edits. Every matrix cell id `<screen>.<state>` is the exact name of one test (129 cells; the tests are in the screen tickets, listed per screen below).
- Constrained fields cite `data-model.md` and the exact `Entity.field` in the implementing task.

## Path conventions

Python package `safetycase/`, schemas in `schema/`, data in `data/`, tests in `tests/` (S1, S2) and `web/tests/` (S3), static site in `web/`, deploy files in `deploy/`, scripts in `scripts/` (plan.md Project Structure).

---

## Phase 1: Setup, the walking skeleton (ticket 0)

**Purpose and goal**: Ticket 0 is split in two halves that merge before anything else starts: the backend and gate half (Ticket 00) and the UI prototype half, U6 (Ticket 01). Every later ticket is blocked by both.

### Ticket 00: Walking skeleton: package, gate, CI, static stub, deploy stub

**Why:** Every later ticket needs a green `scripts/gate.sh` and a CI path, and the whole chain (check, assemble, static page, deploy) must work end to end on a toy case before real content lands (plan: Walking skeleton; Constitution V; FACTORY Gate is `pending: ticket 0`; ADR 0010).

**Tasks:** T001 to T011 (11 tasks) | **Risk tier:** T2 (`scripts/gate.sh`, `.github/`, `web/wrangler.jsonc`, `deploy/`) | **Release:** R1 | **Depends on:** none

- [ ] T001 Write the failing test `tests/test_skeleton.py` first: `safetycase check case.yaml` exits 0 on the toy case; `safetycase assemble --results tests/fixtures/toy-results.json` writes `snapshot.json` listing 3 elements; `assemble` exits non-zero on a missing results file. Satisfies: FR-006.
- [ ] T002 Create the uv package: `pyproject.toml`, `uv.lock`, `safetycase/__init__.py`, `safetycase/cli.py` with subcommands `check`, `assemble`, `run` and `diff` (the last two print `not implemented` and exit 2). Python 3.12. Satisfies: none (infrastructure; see Why).
- [ ] T003 [P] Create the hello case `case.yaml` (one top claim, one strategy, one undeveloped claim, one context) and `defeaters.yaml` containing `[]`; pin and record the exact `gsn2x -c` command (research/09) as a comment at the top of `scripts/gate.sh`; it passes with zero errors. Satisfies: FR-006.
- [ ] T004 [P] Create the toy results file `tests/fixtures/toy-results.json` and the stub `safetycase/snapshot.py` (`assemble` reads `case.yaml` and the results and writes `snapshot.json`). Satisfies: none (infrastructure; see Why).
- [ ] T005 Create `scripts/gate.sh` with modes `fast` (ruff, pytest not `slow`, tsc, eslint), `full` (fast plus gitleaks on the repo and on `web/out`, osv-scanner, `gsn2x -c`, assemble, `next build`, Playwright, Lighthouse placeholder) and `slow` (pytest `slow`; first checks `df -h /` shows at least 10 GB free, else exits non-zero). Each step prints its name and exit code. Satisfies: SC-005.
- [ ] T006 [P] Create `.gitleaks.toml` and `.osv-scanner.toml` (repo root) so the gitleaks step scans the repo and `web/out`. Satisfies: SC-005.
- [ ] T007 [P] Create `.github/workflows/gate.yml` that runs `scripts/gate.sh full` on pull requests and on pushes to `main` (public repo, free Actions minutes); document in the file header that the box runs the gate if Actions is refused. Satisfies: none (infrastructure; see Why).
- [ ] T008 Create the Next static-export stub: `web/package.json`, `web/next.config.ts` (`output: 'export'`), `web/tsconfig.json`, `web/eslint.config.mjs`, `web/app/layout.tsx`, `web/app/page.tsx` listing the claim ids read from `web/data/snapshot.json`. Satisfies: none (infrastructure; see Why).
- [ ] T009 [P] Create `web/playwright.config.ts` (projects chromium, webkit, firefox; viewports 1280x800 and 375x667; `@axe-core/playwright`) and `web/tests/e2e/skeleton.spec.ts` asserting the stub page lists the toy claims and has zero serious or critical axe violations. Satisfies: SC-003, SC-013.
- [ ] T010 Create the stub deploy to Workers: `web/wrangler.jsonc` (Worker `safety-argument`, static assets `./out`), `deploy/stub-deploy.sh` (honours `SAFETY_DEPLOY_CMD`; copies `out/` to a temp dir; records and returns the sha256 of `snapshot.json`) and `tests/test_deploy_stub.py` asserting the recorded hash equals the served `snapshot.json` hash. Satisfies: FR-040.
- [ ] T011 Orchestrator: update `docs/i2p/FACTORY.md` Gate and CI path lines to `scripts/gate.sh fast|full|slow` and Actions; mark the commands in `specs/001-av-safety-case/quickstart.md` live; record the red run then the green run on the ticket (Constitution V). Branch protection is then enabled by the operator or orchestrator. Satisfies: none (infrastructure; see Why).

### Ticket 01: UI prototype half of ticket 0 (U6): fixture shell with a ?state= switch per matrix cell

**Why:** Stage 06 U6 requires a clickable prototype on the real stack before any screen ticket, so friction is found at 375 and 1280 while it is cheap to fix (J-1 to J-8, `docs/ui/05-screens/matrix.csv`, ADR 0019, 0020).

**Tasks:** T012 to T018 (7 tasks) | **Risk tier:** T2 (stubs `web/app/owner/`) | **Release:** R1 | **Depends on:** Ticket 00

- [ ] T012 [P] Write failing `web/tests/prototype/flows.spec.ts` first: completes J-1, J-2, J-3, J-4 and J-8 by clicks only, at 1280x800 and 375x667, on fixture data, within each journey's optimal step count. Satisfies: SC-016.
- [ ] T013 [P] Write failing `web/tests/prototype/flows-owner.spec.ts`: completes J-5, J-6 and J-7 by clicks only against fixture owner pages (no auth, no API). Satisfies: SC-016.
- [ ] T014 [P] Write failing `web/tests/prototype/matrix-states.spec.ts`: reads `docs/ui/05-screens/matrix.csv`, and for each of its 130 rows loads `<route>?state=<state>` and asserts the page root carries `data-cell="<screen>.<state>"`; tests are named `prototype.<screen>.<state>`. Satisfies: none (infrastructure; see Why).
- [ ] T015 Create `web/lib/state.ts` and `web/components/StateSwitch.tsx`: parse `?state=`; active only when `NEXT_PUBLIC_STATE_SWITCH=1`, a no-op in production builds. Satisfies: none (infrastructure; see Why).
- [ ] T016 Create the fixture data `web/lib/fixtures/prototype.ts` (hand-made, 9 claims, 4 branches, runs, a diff); it is replaced by snapshot data in each screen ticket and never ships (a later check scans `web/out`). Satisfies: none (infrastructure; see Why).
- [ ] T017 Create route stubs for all 12 routes in `docs/ui/02-ia/routes.csv`: `web/app/page.tsx`, `web/app/argument/page.tsx`, `web/app/argument/cae/page.tsx`, `web/app/claims/[claim_id]/page.tsx` (with `generateStaticParams`), `web/app/confidence/page.tsx`, `web/app/methodology/page.tsx`, `web/app/sources/page.tsx`, `web/app/standards/page.tsx`, `web/app/owner/page.tsx`, `web/app/owner/runs/[run_id]/page.tsx`, `web/app/owner/draft/page.tsx`, `web/app/owner/callback/page.tsx`. Satisfies: none (infrastructure; see Why).
- [ ] T018 Orchestrator or operator: click through every journey at 375 and 1280 once and record friction in `docs/ui/06-prototype/notes.md`; each finding becomes a fix on a later screen ticket or a note on `docs/ui/05-screens/<screen>.md`. Satisfies: none (infrastructure; see Why).

**Checkpoint**: gate green on the toy case, prototype clickable; nothing else starts before this.

---

## Phase 2: Foundational (blocks every user story)

**Purpose and goal**: Order: snapshot schema contract (reviewed before any viewer task), then UI shell and theme, primitives, patterns. Screens follow in the story phases.

### Ticket 02: Snapshot schema contract (reviewed before any viewer task)

**Why:** The snapshot is the only interface between tooling, API and viewer (ADR 0011, `contracts/snapshot.md`); freezing it first lets pipeline and viewer tickets run in parallel without drift.

**Tasks:** T019 to T023 (5 tasks) | **Risk tier:** T1 | **Release:** R1 | **Depends on:** Ticket 00

- [ ] T019 Write failing `tests/schema/test_snapshot_schema.py` first: the valid fixture passes; one invalid fixture per invariant fails: probability, score or confidence on a non-leaf claim (FR-023); a number without `source` or `run_id` (FR-012); a strategy without a CAE block type from the five (FR-011); a standards ref without `level` (FR-046); a `SECONDARY` row with null `source` (FR-048); a clause-text field (FR-050); the strings "conforms to" or "compliant with" anywhere (FR-049); a branch with n = 0 and no "no defeaters identified" warning (FR-022). Satisfies: FR-011, FR-012, FR-022, FR-023, FR-046, FR-048, FR-049, FR-050.
- [ ] T020 Create `schema/snapshot.schema.json` for the sections `meta`, `elements`, `claims`, `branches`, `ledger`, `coverage`, `odd`, `standards` per `contracts/snapshot.md`; constrained values cite data-model.md `x-std.relation`, `x-std.level`, `x-cae-block`, `defeaters.type`, `defeaters.status`, `defeaters.reason`; later sections may be empty containers so `assemble` can fill them story by story. Satisfies: FR-011, FR-012, FR-022, FR-023, FR-046, FR-048, FR-053.
- [ ] T021 [P] Create the fixtures `tests/fixtures/snapshot.full.json` (nine rate-ratio claims covering supported, unsupported, defeated, too-close-to-call and undeveloped; defeaters in every status; `TOC` and `SECONDARY` rows; run id `fixture-0001`), `tests/fixtures/snapshot.empty.json` (no published run) and `tests/fixtures/snapshot.partial.json` (one claim lacks results). Fixture numbers are test data only; the later static-site check fails if `fixture-0001` appears in `web/out`. Satisfies: FR-012.
- [ ] T022 [P] Create `web/lib/snapshot.types.ts` (generated from the schema by `web/scripts/gen-types.mjs`) and `web/lib/snapshot.ts` (typed loader; validates `web/data/snapshot.json` with ajv at build and fails the build when invalid). Satisfies: FR-012, FR-023.
- [ ] T023 Orchestrator review gate: review `schema/snapshot.schema.json` against `contracts/snapshot.md` and `docs/ui/05-screens/*.md` data contracts; record the review on the ticket. No viewer ticket starts before this ticket merges. Satisfies: none (infrastructure; see Why).

### Ticket 03: UI shell and theme

**Why:** Every screen shares one frame, one token set and one copy module; building it once keeps the Papyrus identity rules and the no-hard-coded-numbers rule enforceable (ADR 0019, 0020, FR-013, Constitution VII).

**Tasks:** T024 to T030 (7 tasks) | **Risk tier:** T1 | **Release:** R1 | **Depends on:** Ticket 00, Ticket 01, Ticket 02

- [ ] T024 [P] Write failing `web/tests/ui/shell.spec.ts` first: landmarks (banner, navigation, main, contentinfo); skip link is the first tab stop; TopNav has 6 items at 720 and up; BottomNav has 5 items below 720 with Standards under More; the disclaimer footer is on every route; light and dark theme follow `prefers-color-scheme`; focus ring visible. Satisfies: SC-003.
- [ ] T025 [P] Write failing `web/tests/copy-scan.spec.ts` (FR-013): scans `web/copy/*.ts` and fails on any digit outside four-digit years `(19|20)\d{2}` and the exact strings "GSN v3", "UL 4600", "ISO 21448", "ISO 34503", "ISO/TS 5083", "SCSC-141C", "2.0"; includes a seeded violation `web/tests/fixtures/copy-bad.ts` that must fail. Satisfies: FR-013.
- [ ] T026 Create `web/scripts/build-tokens.mjs` generating `web/styles/tokens.css` from `docs/ui/04-system/tokens/*.tokens.json` (DTCG; `*dark*` files hold dark mode); no raw colour, font, easing or spacing values elsewhere. Satisfies: none (infrastructure; see Why).
- [ ] T027 [P] Import the Papyrus brand library (Crown, living-mark states, `tokens.css`) from papyrus-home `public/brand/` (papyrus-home#42) into `web/public/brand/` and record the source commit in `web/public/brand/SOURCE.md`; no new animation, no redrawn Crown. Satisfies: none (infrastructure; see Why).
- [ ] T028 Create `web/scripts/build-copy.mjs` and `web/copy/*.ts` generated from `docs/ui/02-ia/microcopy.csv` (keys such as `common.disclaimer`, `common.loading`, `common.error.network`); copy holds no numbers beyond the FR-013 allowed tokens. Satisfies: FR-013.
- [ ] T029 Create the shell components `web/components/shell/AppShell.tsx`, `SkipLink.tsx`, `TopNav.tsx`, `BottomNav.tsx`, `Footer.tsx`, `Crown.tsx` and wire `web/app/layout.tsx`; the Owner item is absent in R1. Satisfies: SC-003.
- [ ] T030 [P] Create the UI gate files from `~/.claude/skills/idea-to-production/_templates/repo/ui/`: `scripts/ui_gate.py`, `tests/ui/ui.spec.ts`, `lighthouserc.json` (3 runs per page, mobile preset, budgets LCP 2000 ms, TBT 200 ms, CLS 0.1). Satisfies: SC-010, SC-003.

### Ticket 04: Wire the UI gate into scripts/gate.sh (orchestrator)

**Why:** The shell ticket creates the UI gate files, but `scripts/gate.sh` is a protected T2 path, so the orchestrator adds the two steps after the shell merges (stage 06 U7).

**Tasks:** T031 to T031 (1 tasks) | **Risk tier:** T2 (`scripts/gate.sh`) | **Release:** R1 | **Depends on:** Ticket 03

- [ ] T031 Add `step ui "python3 -I scripts/ui_gate.py all"` and `step lighthouse "npx lhci autorun"` to `scripts/gate.sh` full mode; confirm `scripts/gate.sh full` exits 0 on main. Satisfies: SC-010, SC-003.

### Ticket 05: UI primitives

**Why:** Buttons, links, notices, status badges and the living-mark status are used on every screen; one ticket gets their eight states and the five claim statuses right once (components.md, ADR 0020, Constitution VII).

**Tasks:** T032 to T037 (6 tasks) | **Risk tier:** T1 | **Release:** R1 | **Depends on:** Ticket 03

- [ ] T032 [P] Write failing `web/tests/ui/primitives.spec.ts` first, tests named `primitives.<Component>.<state>` for the states in `docs/ui/04-system/components.md` (Button, Link, Card, Notice, EmptyState, ErrorState, OfflineBanner, LivingMarkStatus x8 variants, ClaimStatusBadge x5 variants, DefeaterStatusChip x3, MnCount, SourceLink): word always visible, never icon-only, reduced-motion static frame, targets at least 44 px. Satisfies: FR-015, FR-022, SC-003.
- [ ] T033 [P] Write failing `web/tests/ui/no-new-animation.spec.ts`: no `@keyframes` or custom spinner outside `web/public/brand/`; LivingMarkStatus variants are exactly the eight living-mark states. Satisfies: none (infrastructure; see Why).
- [ ] T034 [P] Create `web/components/ui/Button.tsx`, `Link.tsx`, `Card.tsx`, `Notice.tsx`, `EmptyState.tsx`, `ErrorState.tsx`, `OfflineBanner.tsx` (shadcn parts on Radix, ADR 0020). Satisfies: none (infrastructure; see Why).
- [ ] T035 [P] Create `web/components/ui/LivingMarkStatus.tsx` (places the brand-library mark with a text label; label is the `role="status"` live region). Satisfies: none (infrastructure; see Why).
- [ ] T036 [P] Create `web/components/argument/ClaimStatusBadge.tsx` (five variants: supported, unsupported, defeated, too-close-to-call, undeveloped), `DefeaterStatusChip.tsx` (eliminated, open, residual), `MnCount.tsx` (long form in the accessible name; `0|0` reads "no defeaters identified"), `SourceLink.tsx` (citation, locator, URL, "secondary" tag). Satisfies: FR-015, FR-022.
- [ ] T037 Create the gallery route `web/app/gallery/page.tsx`, built only when `NEXT_PUBLIC_GALLERY=1`, used by the primitives and patterns tests; production builds omit it. Satisfies: none (infrastructure; see Why).

### Ticket 06: UI patterns: argument tree, detail panel, view switch

**Why:** The argument tree and claim detail are the core reading surface for J-1 and J-4 (ADR 0020, ADR 0019 direction C outline-first); keyboard order is an SC-003 criterion.

**Tasks:** T038 to T041 (4 tasks) | **Risk tier:** T1 | **Release:** R1 | **Depends on:** Ticket 05

- [ ] T038 Write failing `web/tests/ui/patterns-argument.spec.ts` first: tab order is view switch, every claim node in the tree, every link and control in the detail panel, each with a visible focus indicator; selected claim has `aria-current="true"` and scrolls into view; undeveloped branches collapsed and visibly marked; node text clamps at 6 lines at 375 with Show more. Satisfies: FR-029, FR-033, SC-003.
- [ ] T039 [P] Create `web/components/argument/ArgumentTree.tsx`, `ArgumentNode.tsx`, `DisclosureToggle.tsx` (nested `<ul>`, static HTML, ids never truncate). Satisfies: FR-029.
- [ ] T040 [P] Create `web/components/argument/DetailPanel.tsx` (sections in order: criterion, evidence, results, defeaters, miles needed, context, assumptions, justifications; each defeater a separate assertion) and `web/lib/selection.ts` (selected claim kept in the query string). Satisfies: FR-029, FR-030.
- [ ] T041 [P] Create `web/components/argument/ViewSwitch.tsx` (two links `/argument` and `/argument/cae`, selection preserved in the query string). Satisfies: FR-033.

### Ticket 07: UI patterns: data rows, results table, ledger, coverage

**Why:** Results, ledger and coverage tables carry the numbers that interviewers probe; building them once with fixture data keeps formatting and phone reflow uniform (components.md, FR-030, FR-032).

**Tasks:** T042 to T044 (3 tasks) | **Risk tier:** T1 | **Release:** R1 | **Depends on:** Ticket 05

- [ ] T042 Write failing `web/tests/ui/patterns-data.spec.ts` first: DataRow stacks to a two-column list at 375; ResultsTable scrolls inside a focusable labelled region with a scroll hint; DefeaterLedger filters by branch and status with native `<select>` and sorts by status then id; CoverageMatrix shows `covered` or `gap` as word plus icon; every number is formatted from the fixture snapshot. Satisfies: FR-030, FR-032, FR-024, FR-025, FR-026, SC-003.
- [ ] T043 [P] Create `web/components/data/DataRow.tsx` and `ResultsTable.tsx` (per spread: median, 95% interval, P(RR < 1), status; caption names the unit). Satisfies: FR-030.
- [ ] T044 [P] Create `web/components/data/DefeaterLedger.tsx` (columns id, type, target, status chip, reason) and `CoverageMatrix.tsx` (argument coverage, defeater coverage as counts or `n/a`, ODD matrix). Satisfies: FR-032, FR-024, FR-025, FR-026.

**Checkpoint**: schema merged and reviewed; shell, primitives and patterns pass `scripts/gate.sh full`.

---

## Phase 3: User Story 1 - Follow the argument to a claim (P1, R1) (J-1)

**Purpose and goal**: Goal: build pipeline (check, inputs, model, status, assemble) and the J-1 screens. Independent test: build the shipped case, open the built site at 1280x800, reach a city x outcome claim from home in 6 steps, read criterion, evidence, posterior and the branch's residual-doubt list.

### Ticket 08: Case schema and well-formedness checker

**Why:** Constitution II: the case must pass every well-formedness rule before anything else runs (FR-001 to FR-005; S1 seam; US1 acceptance scenario 1).

**Tasks:** T045 to T049 (5 tasks) | **Risk tier:** T1 | **Release:** R1 | **Depends on:** Ticket 00, Ticket 02

- [ ] T045 [P] [US1] Write `web/tests/e2e/j1.spec.ts` first, marked `test.fixme` until the claim screen ticket: from home, reach a city x outcome claim in 6 steps and read criterion, evidence, posterior median, interval, P(RR < 1) and the branch's residual-doubt list; no dead end (US1 acceptance 2, 3, 5). Satisfies: FR-029, FR-030, SC-016.
- [ ] T046 [P] [US1] Write failing `tests/case/test_wellformed.py` with fixtures `tests/fixtures/case/bad-schema.yaml`, `bad-link.yaml`, `bad-unsupported.yaml`, `bad-orphan.yaml`, `bad-cycle.yaml`, `bad-two-roots.yaml`: each exits non-zero and prints the element id and the rule (schema rule, the disallowed link, the unsupported id, the orphan id, the cycle, the roots); the good fixture exits 0. Satisfies: FR-001, FR-002, FR-003, FR-004, FR-005.
- [ ] T047 [US1] Create `schema/case.schema.json` and `schema/defeaters.schema.json` (our keys only as scalar `x-` keys, ADR 0016; data-model.md `x-cae-block`, `x-odd`, `x-rate-ratio`, `x-spi`, `x-note`, `defeaters.type`, `defeaters.status`, `defeaters.reason`). Satisfies: FR-001.
- [ ] T048 [US1] Create `safetycase/case/loader.py` (reads `case.yaml` and `defeaters.yaml` from a git ref via `git show`) and `safetycase/case/rules.py` (GSN v3 Table 1:2-2 link matrix, unsupported-not-undeveloped, orphans, cycles, single root). Satisfies: FR-002, FR-003, FR-004, FR-005.
- [ ] T049 [US1] Wire `safetycase check <ref>` in `safetycase/cli.py`: exit non-zero and print the element id and rule for every violation. Satisfies: FR-001, FR-002, FR-003, FR-004, FR-005.

### Ticket 09: Shipped case and defeaters (operator-owned content)

**Why:** The argument itself is the product: one top claim, four branches, nine city x outcome claims and the named defeaters (ADR 0002, 0004, 0009; FR-007 to FR-010, FR-027). Claim text is operator-owned (FACTORY extra escalation).

**Tasks:** T050 to T054 (5 tasks) | **Risk tier:** T1 (plus FACTORY escalation: claim text and acceptance criterion need the operator's recorded yes) | **Release:** R1 | **Depends on:** Ticket 08

- [ ] T050 [US1] Write failing `tests/case/test_shipped_case.py` first: exactly one top claim supported through one strategy by four branch claims (FR-007); every leaf under the architectural and behavioral branches is `undeveloped` and none links to evidence (FR-008); exactly nine rate-ratio claims with `x-rate-ratio` city x outcome and no pooled claim (FR-009); monitoring has a lagging SPI claim with evidence and a leading SPI claim undeveloped with note "pending: road-digital-twin" (FR-010); the three named defeaters exist with type, target and non-empty reason (FR-027); both undeveloped branch notes name STPA and ISO 21448 clauses 6 to 9 (FR-052). Satisfies: FR-007, FR-008, FR-009, FR-010, FR-027, FR-052.
- [ ] T051 [US1] Create the shipped `case.yaml` (replaces the hello case) per `docs/i2p/j001-av-safety-case/spec.md` claim text and `docs/model-spec.md`. Satisfies: FR-007, FR-008, FR-009, FR-010, FR-052.
- [ ] T052 [P] [US1] Create `defeaters.yaml` with D-benchmark-like-for-like (undercutting, on the in-service strategy), D-vru-risk-transfer (rebutting, on the in-service claim), D-negligent-driving (rebutting, on the behavioral branch claim); statuses and reasons as the operator records them (data-model.md `defeaters.status`, `defeaters.reason`). Satisfies: FR-027, FR-021.
- [ ] T053 [P] [US1] Create `tests/case/test_gsn2x.py` (marker `gsn2x`, full gate) running the pinned `gsn2x -c` command on the shipped case with zero errors, and `safetycase/case/gsn2x_export.py` (stripped export for gsn2x only, the ADR 0014 fallback if `x-` keys are rejected). Satisfies: FR-006.
- [ ] T054 [US1] Operator gate: the operator reviews and approves claim text, acceptance criterion wording and the defeater statuses and reasons; record the approval reference on the ticket before merge. Satisfies: none (infrastructure; see Why).

### Ticket 10: Sourced inputs and SGO fixture

**Why:** Constitution I: every input value carries a citation, locator and URL, and no Waymo hub CSV is ever committed (ADR 0006, 0023; FR-012, FR-018, FR-019; research/06, 07).

**Tasks:** T055 to T058 (4 tasks) | **Risk tier:** T1 (plus operator review of the figures' sources) | **Release:** R1 | **Depends on:** Ticket 00

- [ ] T055 [P] [US1] Write failing `tests/inputs/test_inputs.py` first: an input value without `source` exits non-zero naming its path (FR-012); `tests/inputs/test_sgo.py`: de-duplicate by Same Incident ID keeping the highest Report Version, emit per city the fleet VRU-involved crash share, plus the all-locations human versus fleet VRU counts, each with a source (FR-018); `tests/test_repo_scan.py`: no Waymo hub CSV in the repository and the build reads fleet and benchmark figures only from `data/inputs.yaml` (FR-019). Satisfies: FR-012, FR-018, FR-019, SC-006.
- [ ] T056 [US1] Create `data/inputs.yaml`: per city rider-only miles M, per city x outcome fleet count k and benchmark rate b (Kusano 2025 Table 4 dynamic-adjusted default; Scanlon 2024 static for sensitivity), ODD dimension lists, default parameters, SGO fixture reference; every value `{value, source: {cite, locator, url}}` (data-model.md `inputs.yaml`, research/06, 07). Satisfies: FR-012, SC-006.
- [ ] T057 [P] [US1] Create `data/sgo-fixture.csv` (committed subset of the NHTSA SGO ADS CSV) and `safetycase/inputs/sgo.py` (dedup, VRU shares). Satisfies: FR-018.
- [ ] T058 [P] [US1] Create `safetycase/inputs/loader.py` (rejects a value lacking `source`) and `scripts/check_no_hub_csv.py` (repo scan, wired into `scripts/gate.sh fast` by the orchestrator). Satisfies: FR-012, FR-019.

### Ticket 11: Hierarchical model, summaries and run identity (operator-reviewed)

**Why:** The model is the quantitative core (ADR 0005, 0023, `docs/model-spec.md`, operator-owned); posteriors per claim and spread, MCSE and a reproducible run id feed every status (FR-014, FR-020; ADR 0014, 0015).

**Tasks:** T059 to T063, T187 (6 tasks) | **Risk tier:** T1 (plus FACTORY escalation: stats model; operator reviews the code line by line) | **Release:** R1 | **Depends on:** Ticket 10

- [ ] T059 [P] [US1] Write failing `tests/model/test_model_fast.py` first (not `slow`): a tiny-sampler smoke fit on one claim returns median, 95% interval, P(RR < 1), P(RR > 1), MCSE for each spread in the set; and `tests/model/test_run_id.py`: `run_id` is the first 12 hex digits of sha256 over canonical JSON (sorted keys, no whitespace) of parameters including seed plus the commit SHA; identical input gives the same id, a different seed a different id. Satisfies: FR-014, FR-020.
- [ ] T060 [P] [US1] Create `safetycase/model/params.py`: parameters and ranges (threshold default 0.95 in [0.80, 0.999]; spreads default {0, 0.2, 0.4}, 1 to 5 values each in [0, 1.0]; mu_sd default 1 in [0.1, 5]; tau_scale default 0.5 in [0.05, 2]; seed integer in [0, 2^31 - 1]); data-model.md `Run parameters` is canonical; shared with the API in R2. Satisfies: FR-020.
- [ ] T061 [US1] Create `safetycase/model/model.py` (PyMC hierarchical model per `docs/model-spec.md`, `cores=1`) and `safetycase/model/summaries.py` (median, 95% equal-tailed interval, P(RR < 1), P(RR > 1), MCSE, ess for each of the nine claims and each spread). Satisfies: FR-014, SC-002.
- [ ] T062 [US1] Create `safetycase/model/run.py` and wire `safetycase run --params p.json`: writes `results/<run_id>.json` (data-model.md `Results file`: run_id, ref, commit_sha, params, per claim and spread values, diagnostics) with `run_id` on every output. Satisfies: FR-012, FR-020, FR-014.
- [ ] T187 [P] [US1] Write failing `tests/model/test_diagnostics.py` first (S1): diagnostics that fail (R-hat, ESS, divergences past the `docs/model-spec.md` thresholds) trigger exactly one retry; a second failure ends the run as `failed: diagnostics`, `assemble` refuses to derive claim statuses from it, and the last published snapshot is untouched (`test_failed_diagnostics_never_publish`). Satisfies: FR-059.
- [ ] T063 [US1] Operator gate: line-by-line review of `safetycase/model/` and the status-affecting parameters; record approval on the ticket. Satisfies: none (infrastructure; see Why).

### Ticket 12: Model validation and baseline run (box only, slow)

**Why:** The model must recover known rate ratios, rerun byte-identically on one host and finish inside the budget before its results can back a published claim (SC-001, SC-002, SC-011; Constitution IX; research/11). Runs on the box only.

**Tasks:** T064 to T067 (4 tasks) | **Risk tier:** T1 | **Release:** R1 | **Depends on:** Ticket 11

- [ ] T064 [P] [US1] Write failing `tests/model/test_recovery.py` (`slow`): synthetic data from known rate ratios (truths in `docs/model-spec.md`, default seed, exposure 100x): 95% intervals contain the true RR for at least 8 of 9 claims and medians are within 15% for at least 8 of 9. Satisfies: SC-001.
- [ ] T065 [P] [US1] Write failing `tests/model/test_determinism.py` (`slow`): two runs with the same parameters, seed, lockfile and host give byte-identical `results/<run_id>.json`. Satisfies: SC-002.
- [ ] T066 [P] [US1] Write failing `tests/model/test_runtime.py` (`slow`): a default run finishes in 120 s or less on the box. Satisfies: SC-011.
- [ ] T067 [US1] On the box (check `df -h /` first; hold when under 10 GB free): run `scripts/gate.sh slow`, then `safetycase run` with default parameters and commit the baseline `data/runs/<baseline_run_id>.json` (ADR 0015); the Mac and CI use it through `assemble`. Satisfies: SC-001, SC-002, SC-011, FR-020.

### Ticket 13: Claim status rule and causes

**Why:** Status is the headline of the whole site; ADR 0009's precedence (defeated, unsupported, supported) and its causes must be exact and tested one rule line at a time (FR-015, FR-016; Constitution III).

**Tasks:** T068 to T070 (3 tasks) | **Risk tier:** T1 | **Release:** R1 | **Depends on:** Ticket 08

- [ ] T068 [P] [US1] Write failing `tests/case/test_status.py` first, one fixture per FR-015 rule line: leaf supported (P(RR < 1) - 2 x MCSE >= threshold at every spread); leaf defeated (P(RR > 1) - 2 x MCSE >= threshold at any spread); otherwise unsupported, labelled "too close to call at this run size" when within 2 x MCSE; an `open` defeater (any type, on the claim, its strategy or supporting evidence) caps at unsupported while `eliminated` and `residual` do not; undeveloped claim or strategy or empty support set is unsupported; a non-rate leaf with evidence is supported unless capped; strategies and evidence have no status; parent claim takes the worst of its supports; precedence defeated > unsupported > supported. Satisfies: FR-015.
- [ ] T069 [P] [US1] Write failing `tests/case/test_causes.py`: every `unsupported` rate-ratio claim lists each spread at which the criterion fails and the id of each open defeater that caps it. Satisfies: FR-016.
- [ ] T070 [US1] Create `safetycase/case/status.py` (status in module `case`, ADR 0009 as amended) returning status, label and causes. Satisfies: FR-015, FR-016.

### Ticket 14: Miles needed (planning approximation)

**Why:** The serious-injury claim answer is "how many more miles" or "never at this rate"; a deterministic closed-form approximation avoids re-sampling (ADR 0013; FR-017).

**Tasks:** T071 to T072 (2 tasks) | **Risk tier:** T1 (plus operator review: model directory) | **Release:** R1 | **Depends on:** Ticket 13

- [ ] T071 [US1] Write failing `tests/model/test_miles.py` first: (a) "not attainable at the current rate" when observed r = k/m >= benchmark b; (b) "not attainable: benchmark uncertainty dominates" when Phi(-ln(r/b)/sigma) < threshold with sigma = ln(1 + largest spread); (c) otherwise additional rider-only miles by bisection on the log of the extra miles to 1% relative tolerance, deterministic; exactly one of the three, in that order; a claim unsupported only by an open defeater gets no value. Satisfies: FR-017.
- [ ] T072 [US1] Create `safetycase/model/miles.py` (pure function, no sampling). Satisfies: FR-017.

### Ticket 15: Snapshot assembly (S1 seam)

**Why:** `safetycase assemble` turns case, inputs and a results file into the one snapshot the site reads (ADR 0011, 0015; FR-011, FR-012, FR-023; S1 seam).

**Tasks:** T073 to T075 (3 tasks) | **Risk tier:** T1 | **Release:** R1 | **Depends on:** Ticket 02, Ticket 13, Ticket 14, Ticket 10, Ticket 09

- [ ] T073 [P] [US1] Write failing `tests/snapshot/test_assemble.py` first: output validates against `schema/snapshot.schema.json`; every strategy gets a CAE block type from {decomposition, substitution, concretion, calculation, evidence incorporation} (FR-011); an input without `source` or an output without `run_id` exits non-zero naming its path (FR-012); no probability, score or confidence on a non-leaf claim (FR-023); `meta` holds run_id, release, commit_sha, built_at, sources[] (FR-031 data); rate-ratio leaves carry counts, miles, benchmark with source, per-spread results and miles needed (FR-030 data). Satisfies: FR-011, FR-012, FR-023, FR-030, FR-031, SC-006.
- [ ] T074 [US1] Replace the stub `safetycase/snapshot.py` with the real assembler (meta, elements, claims; `branches`, `ledger`, `coverage`, `odd`, `standards` emitted as valid empty containers until their tickets land; `standards` filled by the standards-engine ticket). Satisfies: FR-011, FR-012, FR-023, FR-053.
- [ ] T075 [US1] Wire `safetycase assemble --results <file>` and create `scripts/build-site.sh` (assemble, copy to `web/data/snapshot.json`, then `next build`); the Mac, CI and the web build use only `assemble` with the committed baseline `data/runs/<baseline_run_id>.json`. Satisfies: FR-012.

### Ticket 16: Screen: home

**Why:** Home is the entry for J-1 and J-2: what the case is, the top claim framed as deliberate, the results line and the disclaimer in the first viewport (FR-028; ADR 0019; `docs/ui/05-screens/home.md`).

**Tasks:** T076 to T078 (3 tasks) | **Risk tier:** T1 | **Release:** R1 | **Depends on:** Ticket 15, Ticket 06, Ticket 07, Ticket 04

- [ ] T076 [US1] Write failing `web/tests/ui/home.spec.ts` first, one test per matrix cell named exactly by its id: `home.ideal`, `home.empty`, `home.loading`, `home.error-network`, `home.signed-out`, `home.partial`, `home.error-validation`, `home.permission-denied`, `home.offline`, `home.extreme-content`; home.ideal asserts the four first-viewport items at 375x667 and 1280x800. Satisfies: FR-028, FR-013, SC-003.
- [ ] T077 [US1] Switch the data source from prototype fixtures to the assembled snapshot: `web/lib/snapshot.ts` reads `web/data/snapshot.json`; `?state=` variants load `tests/fixtures/snapshot.empty.json` and `snapshot.partial.json` only when `NEXT_PUBLIC_STATE_SWITCH=1`. Satisfies: FR-012.
- [ ] T078 [US1] Create `web/app/page.tsx` and `web/components/home/HomeHero.tsx`, `ResultsLine.tsx`, `TopClaimFrame.tsx`: title, what-it-is line, "Top claim: not yet supported. 3 of 4 branches are deliberately undeveloped", "Developed branch: n of 9 claims supported, ..." (all counts from the snapshot), the disclaimer "illustrative case on public data, not any company's safety case", Open the argument, and the outline of top claim, strategy and four branches. Satisfies: FR-028, FR-013.

### Ticket 17: Screen: argument (GSN view)

**Why:** The argument page is where J-1 steps 2 and 3 happen: expand the in-service branch, see undeveloped branches flagged, select a claim (FR-029; `docs/ui/05-screens/argument-gsn.md`).

**Tasks:** T079 to T080 (2 tasks) | **Risk tier:** T1 | **Release:** R1 | **Depends on:** Ticket 16

- [ ] T079 [US1] Write failing `web/tests/ui/argument-gsn.spec.ts` first, one test per cell named exactly by its id: `argument-gsn.ideal`, `argument-gsn.empty`, `argument-gsn.loading`, `argument-gsn.error-network`, `argument-gsn.signed-out`, `argument-gsn.partial`, `argument-gsn.error-validation`, `argument-gsn.permission-denied`, `argument-gsn.offline`, `argument-gsn.extreme-content`. Satisfies: FR-029, FR-008, SC-003.
- [ ] T080 [US1] Create `web/app/argument/page.tsx` using ArgumentTree, DetailPanel (summary beside at 1280, below at 375, link to the claim page), ViewSwitch and the legend `argument.legend.undeveloped`. Satisfies: FR-029, FR-008.

### Ticket 18: Screen: claim

**Why:** The claim page is the end of J-1: criterion, evidence with source links, results per spread, miles needed and defeaters, with the link to the branch's residual doubts (FR-029, FR-030, FR-017 display; `docs/ui/05-screens/claim.md`).

**Tasks:** T081 to T083 (3 tasks) | **Risk tier:** T1 | **Release:** R1 | **Depends on:** Ticket 17

- [ ] T081 [US1] Write failing `web/tests/ui/claim.spec.ts` first, one test per cell named exactly by its id: `claim.ideal`, `claim.empty`, `claim.loading`, `claim.error-network`, `claim.signed-out`, `claim.partial`, `claim.error-validation`, `claim.permission-denied`, `claim.offline`, `claim.extreme-content`; claim.error-validation covers an unknown `claim_id` (ErrorState notfound). Satisfies: FR-029, FR-030, SC-003.
- [ ] T082 [US1] Create `web/app/claims/[claim_id]/page.tsx` (`generateStaticParams` from the snapshot) with criterion, evidence list of SourceLink, ResultsTable, DefeaterStatusChip list, miles needed or its reason, context, assumptions, justifications, and the link to the branch's residual doubts on `/confidence`. Satisfies: FR-029, FR-030, FR-017, FR-013.
- [ ] T083 [US1] Remove `test.fixme` from `web/tests/e2e/j1.spec.ts` and make it pass: J-1 completes in 6 steps from home with no dead end. Satisfies: SC-016.

### Ticket 19: Screens: methodology and sources

**Why:** Interviewers probe the model and every number's primary source; these two pages are the alternates J-1.A1 and J-1.A2 (FR-031; `docs/ui/05-screens/methodology.md`, `sources.md`).

**Tasks:** T084 to T086 (3 tasks) | **Risk tier:** T1 | **Release:** R1 | **Depends on:** Ticket 16

- [ ] T084 [P] [US1] Write failing `web/tests/ui/methodology.spec.ts` and `web/tests/ui/sources.spec.ts` first (disjoint files), one test per cell named exactly by its id: `methodology.ideal`, `methodology.empty`, `methodology.loading`, `methodology.error-network`, `methodology.signed-out`, `methodology.partial`, `methodology.error-validation`, `methodology.permission-denied`, `methodology.offline`, `methodology.extreme-content`, `sources.ideal`, `sources.empty`, `sources.loading`, `sources.error-network`, `sources.signed-out`, `sources.partial`, `sources.error-validation`, `sources.permission-denied`, `sources.offline`, `sources.extreme-content`. Satisfies: FR-031, FR-012, SC-003.
- [ ] T085 [P] [US1] Create `web/app/methodology/page.tsx`: model specification, priors, acceptance rule, spread set and source list, each source linked to its primary URL, and the note that reruns on a different host agree within MCSE (SC-002 caveat). Satisfies: FR-031.
- [ ] T086 [P] [US1] Create `web/app/sources/page.tsx`: every `meta.sources[]` entry with citation, locator, URL and the secondary flag. Satisfies: FR-031, FR-012.

**Checkpoint**: US1 independently testable: J-1 completes in 6 steps on the built site.

---

## Phase 4: User Story 2 - Recruiter reads the headline on a phone (P1, R1) (J-2)

**Purpose and goal**: Goal: the first viewport and the static-only guarantees. Independent test: open home at 375x667 and read the first viewport without scrolling; stop the API and reload.

### Ticket 20: Phone headline and static-only guarantees

**Why:** The recruiter decides in seconds, and the guest site must keep working with the box down and make no API or cookie traffic (FR-028, FR-034, SC-004, SC-012; ADR 0008).

**Tasks:** T087 to T091 (5 tasks) | **Risk tier:** T1 | **Release:** R1 | **Depends on:** Ticket 16, Ticket 18, Ticket 19

- [ ] T087 [P] [US2] Write failing `web/tests/e2e/j2-phone.spec.ts` first: at 375x667 and at 1280x800 the first viewport shows what the case is, the framed top-claim status, the results line and the disclaimer without scrolling; J-2 completes in 2 steps. Satisfies: FR-028, SC-016.
- [ ] T088 [P] [US2] Write failing `web/tests/e2e/static-only.spec.ts`: browsing every R1 journey issues only same-origin static requests and none to an API URL (FR-034); no `Set-Cookie` header on any guest response and nothing in storage (SC-012). Satisfies: FR-034, SC-012.
- [ ] T089 [P] [US2] Write failing `web/tests/e2e/box-down.spec.ts`: with the API stopped (or unreachable) the site serves and `snapshot.json` sha256 equals the last published hash. Satisfies: SC-004.
- [ ] T090 [US2] Create `scripts/check_static_site.py` (wired into `scripts/gate.sh full` by the orchestrator): `web/out` has no API URL, no `fixture-0001`, no `StateSwitch` activation, no `gallery` route, no inline `Set-Cookie`; guest HTML references no owner chunk. Satisfies: FR-034, SC-004, SC-012.
- [ ] T091 [US2] Fix any first-viewport overflow found by `j2-phone.spec.ts` in `web/components/home/HomeHero.tsx` (no new tokens or animation). Satisfies: FR-028.

**Checkpoint**: US2 independently testable: first viewport at 375x667 and box-down check.

---

## Phase 5: User Story 3 - Confidence and what would change my mind (P2, R1) (J-3)

**Purpose and goal**: Goal: ledger, m|n, coverage, confidence page, walkthrough. Independent test: open the confidence page and find ledger, m|n per branch, residual doubts and miles needed.

### Ticket 21: Defeater ledger, m|n and coverage

**Why:** How doubt is handled is the second thing interviewers probe: the ledger, Baconian m|n per branch and three coverage measures (ADR 0004; FR-021 to FR-026; Constitution III).

**Tasks:** T092 to T095 (4 tasks) | **Risk tier:** T1 | **Release:** R1 | **Depends on:** Ticket 15, Ticket 09

- [ ] T092 [P] [US3] Write `web/tests/e2e/j3.spec.ts` first, marked `test.fixme` until the confidence screen ticket: from home open Confidence in 4 steps and find the ledger, m|n per branch, residual doubts and miles needed for the serious-injury claims. Satisfies: FR-032, SC-016.
- [ ] T093 [P] [US3] Write failing `tests/case/test_ledger.py` first: every defeater emitted with type, target id, status and a non-empty reason, an empty reason exits non-zero (FR-021); `tests/case/test_branches.py`: m, n and open and residual ids per branch, n = 0 gives `0|0` with "no defeaters identified" (FR-022), no confidence field on claims (FR-023), defeater coverage per branch = eliminated / identified or `n/a` (FR-026); `tests/case/test_coverage.py`: argument coverage = leaf claims with evidence / all leaf claims, undeveloped leaves in the denominator (FR-024); ODD matrix over city, road type, time of day, weather, speed band with `covered` or `gap` cells (FR-025). Satisfies: FR-021, FR-022, FR-023, FR-024, FR-025, FR-026.
- [ ] T094 [US3] Create `safetycase/case/ledger.py`, `safetycase/case/branches.py` (data-model.md `defeaters.type`, `defeaters.status`, `defeaters.reason`) and `safetycase/case/coverage.py` (data-model.md `x-odd`). Satisfies: FR-021, FR-022, FR-024, FR-025, FR-026.
- [ ] T095 [US3] Replace the empty `branches`, `ledger`, `coverage`, `odd` stubs in `safetycase/snapshot.py` with the computed sections. Satisfies: FR-022, FR-023, FR-021.

### Ticket 22: Screen: confidence

**Why:** The confidence page answers "how confident, and what would change your mind" in four steps (FR-032; `docs/ui/05-screens/confidence.md`).

**Tasks:** T096 to T098 (3 tasks) | **Risk tier:** T1 | **Release:** R1 | **Depends on:** Ticket 21, Ticket 16

- [ ] T096 [US3] Write failing `web/tests/ui/confidence.spec.ts` first, one test per cell named exactly by its id: `confidence.ideal`, `confidence.empty`, `confidence.loading`, `confidence.error-network`, `confidence.signed-out`, `confidence.partial`, `confidence.error-validation`, `confidence.permission-denied`, `confidence.offline`, `confidence.extreme-content`. Satisfies: FR-032, SC-003.
- [ ] T097 [US3] Create `web/app/confidence/page.tsx`: DefeaterLedger, MnCount per branch, residual doubts by branch, miles needed (or its reason) per unsupported claim, CoverageMatrix. Satisfies: FR-032, FR-017, FR-022, FR-024, FR-025, FR-026.
- [ ] T098 [US3] Remove `test.fixme` from `web/tests/e2e/j3.spec.ts` and make it pass in 4 steps. Satisfies: SC-016.

### Ticket 23: Walkthrough check and rendering

**Why:** The owner persona needs a walkthrough of every node, and its numbers must come from the snapshot, not typed by hand (FR-044; `docs/walkthrough.md` is part of the product).

**Tasks:** T099 to T101 (3 tasks) | **Risk tier:** T1 (plus operator review of the rationale and probe text at stage 11) | **Release:** R1 | **Depends on:** Ticket 21

- [ ] T099 [US3] Write failing `tests/walkthrough/test_walkthrough.py` first: `docs/walkthrough.md` has a `### <id>` heading for every developed claim, strategy and defeater id, each followed by a `**Rationale:**` line and at least one `**Probe:**` line; a hand-typed figure fails; missing id exits non-zero (FR-044). Satisfies: FR-044.
- [ ] T100 [US3] Create `safetycase/walkthrough.py` (renders `docs/walkthrough.md` from `docs/walkthrough.tmpl.md` with snapshot references; check run by `assemble`). Satisfies: FR-044.
- [ ] T101 [US3] Author `docs/walkthrough.tmpl.md` with a section per developed claim, strategy and defeater id; numbers appear only as snapshot references. Satisfies: FR-044.

**Checkpoint**: US3 independently testable: confidence page shows ledger, m|n, residual doubts, miles needed.

---

## Phase 6: User Story 4 - Same argument in CAE (P2, R1) (J-4)

**Purpose and goal**: Goal: the CAE view. Independent test: open Argument, switch to CAE, compare claim ids with the GSN view.

### Ticket 24: Screen: argument (CAE view)

**Why:** Interviewers ask for both notations; the CAE view must show the same claim ids with each strategy's block type and keep the selection (FR-033, FR-011; `docs/ui/05-screens/argument-cae.md`).

**Tasks:** T102 to T104 (3 tasks) | **Risk tier:** T1 | **Release:** R1 | **Depends on:** Ticket 17

- [ ] T102 [P] [US4] Write failing `web/tests/ui/argument-cae.spec.ts` first, one test per cell named exactly by its id: `argument-cae.ideal`, `argument-cae.empty`, `argument-cae.loading`, `argument-cae.error-network`, `argument-cae.signed-out`, `argument-cae.partial`, `argument-cae.error-validation`, `argument-cae.permission-denied`, `argument-cae.offline`, `argument-cae.extreme-content`. Satisfies: FR-033, FR-011, SC-003.
- [ ] T103 [P] [US4] Write failing `web/tests/e2e/j4.spec.ts`: from Argument, switch to CAE in 2 steps; the CAE view renders the same set of claim ids as the GSN view, shows each strategy's block type, and a selected claim stays selected and in view after switching. Satisfies: FR-033, FR-011, SC-016.
- [ ] T104 [US4] Create `web/app/argument/cae/page.tsx` and `web/components/argument/CaeBlockTag.tsx` (block type tag on each strategy). Satisfies: FR-033, FR-011.

**Checkpoint**: US4 independently testable: CAE view matches GSN claim ids.

---

## Phase 7: User Story 5 - Trace the argument to standards (P2, R1) (J-8)

**Purpose and goal**: Goal: catalogue, x-std data, generated matrices, Standards view. Independent test: open `/standards`, pick a standard, check clause number, title, relation and level on each row.

### Ticket 25: Standards catalogue, x-std resolution and matrices

**Why:** The Standards view is generated from the case so it cannot drift; the build must reject unresolved references and rows without a level (ADR 0022; FR-045 to FR-051, FR-053; Constitution IV).

**Tasks:** T105 to T110 (6 tasks) | **Risk tier:** T1 | **Release:** R1 | **Depends on:** Ticket 15, Ticket 08

- [ ] T105 [P] [US5] Write `web/tests/e2e/j8.spec.ts` first, marked `test.fixme` until the standards screen ticket: from home open Standards in 2 steps and see one matrix per standard. Satisfies: FR-047, SC-016.
- [ ] T106 [P] [US5] Write failing `tests/standards/test_resolve.py` first: an `x-std` reference whose `standard`+`clause` is missing from `data/standards.yaml`, or has no `level`, or whose `title` differs from the catalogue, exits non-zero naming the element and the reference (FR-046). Satisfies: FR-046, FR-045.
- [ ] T107 [P] [US5] Write failing `tests/standards/test_matrices.py`: matrices computed from `refs` only (addresses, partial, gap per clause); every row has a `level`; a `SECONDARY` row has non-null `source`; UL 4600 rows carry "Ed. 1 draft numbering, Ed. 3 not confirmed" until confirmed; the notice reads "illustrative trace, not a conformance assessment"; one matrix per standard in scope (FR-047, FR-048, FR-051). Satisfies: FR-047, FR-048, FR-051, FR-049.
- [ ] T108 [P] [US5] Write failing `tests/standards/test_banned_words.py`: a scan of `web/`, the snapshot and `docs/walkthrough.md` finds no "conforms to" or "compliant with" (FR-049), and the catalogue holds clause number and official title only, no clause text field (FR-050). Satisfies: FR-049, FR-050.
- [ ] T109 [US5] Create `safetycase/standards/catalogue.py`, `resolve.py`, `matrix.py` (data-model.md `x-std.standard`, `x-std.clause`, `x-std.title`, `x-std.relation`, `x-std.level`) and extend `schema/case.schema.json` and `schema/defeaters.schema.json` with the `x-std` shape. Satisfies: FR-045, FR-046, FR-047, FR-048, FR-050, FR-051.
- [ ] T110 [US5] Fill the `standards` section in `safetycase/snapshot.py` (catalogue, refs, matrices, notice) and make `safetycase check` run resolution. Satisfies: FR-053, FR-046.

### Ticket 26: Standards catalogue content and x-std on the case (operator checks)

**Why:** Interviewers probe the mapping to UL 4600 and SOTIF; every element, defeater and SPI needs honest references with a verification level (ADR 0022, research/13; FR-045, FR-051 to FR-053).

**Tasks:** T111 to T114 (4 tasks) | **Risk tier:** T1 (plus operator checks of clause numbers) | **Release:** R1 | **Depends on:** Ticket 25, Ticket 09

- [ ] T111 [US5] Write failing `tests/standards/test_coverage_of_elements.py` first: every GSN element, defeater and SPI carries at least one `x-std` reference (FR-045); every `gap` reference sits on the element that would address the clause (data-model.md `x-std.relation`). Satisfies: FR-045.
- [ ] T112 [US5] Create `data/standards.yaml`: one entry per cited clause (`standard_title`, `edition`, `clause`, `title`, `source_url`, `level`, `edition_note`) for ul4600 (Ed. 3), iso21448 (2022), iso5083 (TS 2025), iso26262-2 (2018), iso34503, iso34502, sae-j3016, ieee2846, iso-pas-8800, gsn3 (SCSC-141C), uksosp (draft); titles only, no clause text. Satisfies: FR-047, FR-050, FR-053.
- [ ] T113 [US5] Add `x-std` to every element in `case.yaml`, to every defeater in `defeaters.yaml` and to the SPI definitions beside them; ISO 21448 and ISO 26262-2 rows stay `TOC` or `SECONDARY` until checked, with `SECONDARY` rows naming their source. Satisfies: FR-045, FR-048, FR-053.
- [ ] T114 [US5] Operator gate: confirm UL 4600 Ed. 3 clause numbers in UL Digital View (then drop the edition marker and raise levels to `OP`); decide whether ISO 26262-2 is obtained before R1 (else its rows ship as `TOC`); check ISO 21448 rows against the operator's copy. Open questions are listed in `checklists/standards-trace.md`. Satisfies: FR-051, FR-053.

### Ticket 27: Screen: standards

**Why:** The Standards view is the J-8 answer: one matrix per standard, each row with clause, title, relation and level words (FR-047 to FR-051, SC-015; `docs/ui/05-screens/standards.md`).

**Tasks:** T115 to T119 (5 tasks) | **Risk tier:** T1 | **Release:** R1 | **Depends on:** Ticket 26, Ticket 16

- [ ] T115 [P] [US5] Write failing `web/tests/ui/standards.spec.ts` first, one test per cell named exactly by its id: `standards.ideal`, `standards.empty`, `standards.loading`, `standards.error-network`, `standards.signed-out`, `standards.partial`, `standards.error-validation`, `standards.permission-denied`, `standards.offline`, `standards.extreme-content`. Satisfies: FR-047, FR-048, FR-049, FR-050, SC-003.
- [ ] T116 [P] [US5] Write failing `web/tests/e2e/standards-drift.spec.ts` (SC-015): the rows rendered on `/standards` equal the `x-std` data in the case; every row shows a level word; `TOC` and `SECONDARY` unchecked rows are labelled; a `SECONDARY` row shows its source; no "conforms to" or "compliant with" in `web/out`. Satisfies: SC-015, FR-048, FR-049.
- [ ] T117 [US5] Create `web/app/standards/page.tsx` and `web/components/standards/StandardsMatrix.tsx`, `StandardSection.tsx` (Notice first, DisclosureToggle per standard, definition groups at 375, table at 1280, first 20 rows then Show all); all standard names, clause numbers and titles come from the snapshot. Satisfies: FR-047, FR-048, FR-049, FR-050, FR-051, FR-013.
- [ ] T118 [US5] Fix the nav drift: add Standards to the TopNav item list in `docs/ui/04-system/components.md` (matches `docs/ui/02-ia/navigation.md`) and to `web/components/shell/TopNav.tsx`; under More in `BottomNav.tsx`. Satisfies: FR-047.
- [ ] T119 [US5] Remove `test.fixme` from `web/tests/e2e/j8.spec.ts` and make it pass in 2 steps. Satisfies: SC-016.

**Checkpoint**: US5 independently testable; R1 scope complete.

---

## Phase 8: R1 release hardening

**Purpose and goal**: R1 = US1 to US5. Cross-cutting gates, production deploy and the stage-11 judges. R1 ships independently of R2.

### Ticket 28: R1 cross-cutting gates: accessibility, performance, browsers, traceability

**Why:** R1 ships only when every public page meets WCAG 2.2 AA and the lab budgets on three browsers, and every number traces (SC-003, SC-006, SC-010, SC-013, SC-014 L1, SC-016; Constitution VIII).

**Tasks:** T120 to T125 (6 tasks) | **Risk tier:** T1 | **Release:** R1 | **Depends on:** Ticket 20, Ticket 22, Ticket 24, Ticket 27, Ticket 23

- [ ] T120 [P] Write failing `web/tests/e2e/a11y-all.spec.ts` first: every public route at 375x667 and 1280x800 has zero serious or critical axe violations; a keyboard user tabs in order through the view switch, every claim node and every link and control in the detail panel with a visible focus indicator. Satisfies: SC-003.
- [ ] T121 [P] Write failing `web/tests/e2e/journeys-r1.spec.ts`: each journey completes within its optimal step count: J-1 in 6, J-2 in 2, J-3 in 4, J-4 in 2, J-8 in 2. Satisfies: SC-016.
- [ ] T122 [P] Write failing `tests/test_all_numbers_traced.py`: 100% of snapshot input values have a `source` and 100% of model outputs a `run_id`; structural counts are computed from the case. Satisfies: SC-006, FR-012.
- [ ] T123 [P] Configure the Playwright projects for chromium, webkit (including an iOS-sized viewport) and firefox at 320 to 1440 px in `web/playwright.config.ts` (screenshots and journeys at 375 and 1280; one reflow test asserts no horizontal page scroll at 320x568); locale `en` only. Satisfies: SC-013.
- [ ] T124 [P] Finalize `lighthouserc.json` (3 runs per page, mobile preset, LCP <= 2.0 s, TBT <= 200 ms, CLS <= 0.1 on every public page) and fix regressions in the owning components. Satisfies: SC-010.
- [ ] T125 [P] Create `docs/i2p/j001-av-safety-case/asvs-l1.md`: review of the static public site against its relevant OWASP ASVS 5.0 Level 1 controls (guest pages have no server-side input), each control mapped to a test or an accepted gap. Satisfies: SC-014.

### Ticket 29: R1 production deploy: CSP, site publish and rollback

**Why:** R1 goes live as a static site on Workers with a hash-based CSP and a rollback path (ADR 0018, 0011; plan Environments, deploy and rollback; SC-004, SC-005, SC-012). The Cloudflare token and DNS are operator gates.

**Tasks:** T126 to T130, T184 to T186 (8 tasks) | **Risk tier:** T2 (`web/wrangler.jsonc`, `deploy/`, `scripts/gate.sh`) | **Release:** R1 | **Depends on:** Ticket 28

- [ ] T126 [P] Write failing `web/tests/e2e/csp.spec.ts` first (`csp_header_present`): every page has a CSP header with `default-src 'self'`, `script-src` listing the sha256 of each inline script and no `unsafe-inline`, `img-src 'self' data:`, `style-src 'self'` (inline style hashes; or `'unsafe-inline'` for styles only, recorded), `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'none'`, `form-action 'self'`, and `connect-src 'self'` on guest pages (plus the API and Supabase origins on owner pages only) (guest fallback recorded in ADR 0018 only if the hash list cannot fit); a gate test fails if any page has an inline script without a matching hash; owner pages are always strict. Satisfies: FR-054, SC-012.
- [ ] T127 [P] Write failing `tests/test_site_publish.py`: `safetycase site publish <run>` deploys through a stubbed wrangler, records `snapshot_sha256`, compares it with the live `snapshot.json` after deploy and rolls back on mismatch; earlier snapshots stay in `snapshots/<run_id>.json`; `safetycase site rollback` restores the previous one. Satisfies: FR-040, SC-004.
- [ ] T184 [P] Write failing `tests/test_site_publish_no_tag.py` first: with no release tag in the repository, `safetycase site publish <run>` exits non-zero, does not call the stubbed wrangler and says "no release tag" (`test_publish_refuses_without_release_tag`). Satisfies: FR-056.
- [ ] T185 [P] Write failing `tests/test_site_publish_rollback.py` first: with the stubbed wrangler serving a `snapshot.json` whose sha256 differs from the recorded one, `safetycase site publish` calls `wrangler rollback` to the previous version, marks the job `failed` with reason `rollback`, and logs the run id and commit SHA (`test_hash_mismatch_triggers_rollback`); a matching hash does not roll back. Satisfies: FR-057.
- [ ] T186 [P] Write failing `tests/test_release_tag_gate.py` first: `safetycase site publish` refuses a release tag whose commit has no passing full-gate result and says so; it accepts a `vX.Y.Z` tag on `main` with a passing result (`test_publish_refuses_tag_without_green_gate`). Satisfies: FR-058.
- [ ] T128 Create `web/scripts/csp-hashes.mjs` (sha256 of every inline script in `web/out/`, writes `web/public/_headers`, per route if a line exceeds 2,000 characters; if it still cannot fit, guest pages only fall back to `'unsafe-inline'` and the residual risk is recorded in ADR 0018, owner pages stay strict). Satisfies: FR-054, SC-012.
- [ ] T129 Create `safetycase/site.py` (`site publish`, `site rollback`), finalize `web/wrangler.jsonc` and add the CSP, gitleaks-on-`web/out` and `check_static_site.py` steps to `scripts/gate.sh full`; `site publish` refuses without a release tag, rolls back on a hash mismatch (`wrangler rollback`) and refuses tags without a green gate (orchestrator edits the T2 path). Satisfies: FR-040, FR-056, FR-057, FR-058, SC-005.
- [ ] T130 Operator gate: approve creating the DNS record `safety-argument.papyrus-ai.net` (Keychain Cloudflare token; creating is allowed, deleting is not); approve the first production deploy; run the smoke checks in `quickstart.md`. Satisfies: none (infrastructure; see Why).

### Ticket 30: R1 stage-11 judges and operator review

**Why:** Some requirements no automated seam can check: interviewer answers, the recruiter's 30 seconds and the operator's own mock interview (SC-007 to SC-009; spec Test seams; non-functional notes).

**Tasks:** T131 to T136 (6 tasks) | **Risk tier:** T1 | **Release:** R1 | **Depends on:** Ticket 29

- [ ] T131 [P] Create `docs/i2p/j001-av-safety-case/VERIFY.md` with the procedure and results table for each judge run. Satisfies: SC-007, SC-008, SC-009.
- [ ] T132 [P] Create the held-out list `docs/i2p/j001-av-safety-case/holdout/probes.md` (15 probe questions, answers withheld from builders) and run the fresh-agent interviewer judge on the live site plus walkthrough only: at least 13 of 15 correct. Satisfies: SC-007.
- [ ] T133 Run the recruiter judge at 375x667, timed: the judge states what the site is and its conclusion within 30 s. Satisfies: SC-008.
- [ ] T134 Run the operator mock interview (30 minutes, probe list); record the self-assessed and judged result. Satisfies: SC-009.
- [ ] T135 Manual keyboard and screen-reader pass on every public route; record findings in `VERIFY.md`. Satisfies: SC-003.
- [ ] T136 Operator gate: line-by-line review of claims text and stats code; attach the approvals to the release ticket. Satisfies: none (infrastructure; see Why).

**Checkpoint**: R1 live; judges run; cross-job ticket may start.

---

## Phase 9: User Story 8 - A guest tries an owner page (P3, R2) (J-7)

**Purpose and goal**: Ordered before US6 and US7 because every owner endpoint and page needs the auth boundary. Goal: JWT verification, owner-only, redirect, sign-in return. Independent test: open `/owner` signed out; call each owner endpoint with bad tokens.

### Ticket 31: Owner API skeleton and JWT verification

**Why:** The security boundary of the owner area: only an ES256 token from the Papyrus JWKS with `sub == OWNER_SUB` may change anything (ADR 0007, 0012; FR-035, FR-036; contracts/api.md).

**Tasks:** T137 to T140, T183, T189 (6 tasks) | **Risk tier:** T2 (`safetycase/api/`) | **Release:** R2 | **Depends on:** Ticket 00, Ticket 11

- [ ] T137 [P] [US8] Write `web/tests/e2e/j7.spec.ts` first, marked `test.fixme` until the web auth client ticket: a signed-out visit to `/owner` is redirected in 1 step (J-7). Satisfies: FR-041, SC-016.
- [ ] T138 [P] [US8] Write failing `tests/api/test_auth.py` first: no token, an expired token, a bad signature, a wrong `iss`, a wrong `aud`, a `client_id` that is not the registered safety-argument client, `alg` none and `alg` HS256 each return 401 on every owner route and create no run and change no publication (FR-035); a valid token whose `sub` is not the owner returns 403 and changes nothing (FR-036); `/v1/healthz` is public (`test_healthz_public`); every 401 returns the identical body `{"error":"unauthorized"}` whichever check failed; a token expired by less than 60 s passes and one expired by more fails; other errors have the shape `{error: {code, message, fields?}}`; logs contain no token (`test_logs_contain_no_token`). Satisfies: FR-035, FR-036.
- [ ] T183 [P] [US8] Write failing `tests/api/test_jwks.py` first: the JWKS is cached for 10 minutes (one fetch for requests inside the window, a refetch after it); with the JWKS unreachable and no cached key, an owner route returns 503 `auth_unavailable`, never accepts an unverified token, creates no run and changes no publication (`test_jwks_unavailable_fails_closed`); with a cached key, a valid token still passes inside the window. Satisfies: FR-055, FR-035.
- [ ] T189 [P] [US8] Write failing `tests/api/test_request_rules.py` first: a POST with a content type other than `application/json` returns 415 and one over 16 KB returns 413, each creating no run (`test_post_content_type_415`, `test_post_body_413`). Satisfies: FR-060.
- [ ] T139 [P] [US8] Create `tests/api/conftest.py`: local ES256 keys, a test JWKS and a helper that mints owner and non-owner tokens. Satisfies: FR-035.
- [ ] T140 [US8] Create `safetycase/api/app.py` (FastAPI, CORS for the site origin plus localhost in dev), `safetycase/api/auth.py` (ES256 only, checks `iss`, `aud`, `exp`, `client_id` allowlist against the JWKS cached 10 minutes; 503 `auth_unavailable` when it cannot be fetched and nothing is cached), `safetycase/api/config.py` (`OWNER_SUB`), `safetycase/api/errors.py` (uniform 401 body, 60 s leeway, 415 and 413 guards), route `GET /v1/healthz`. Satisfies: FR-035, FR-036, FR-055, FR-060.

### Ticket 32: Web auth client and owner redirect

**Why:** Owner pages must send a signed-out visitor to Papyrus sign-in and never to another origin; the token stays in memory (ADR 0017; FR-041; research/08).

**Tasks:** T141 to T145 (5 tasks) | **Risk tier:** T2 (`web/lib/auth`, `web/app/owner/`) | **Release:** R2 | **Depends on:** Ticket 31, Ticket 03

- [ ] T141 [US8] Write failing `web/tests/e2e/owner-auth.spec.ts` first against a mock Papyrus server: a signed-out `/owner` redirects to sign-in with `next=/owner`; a `next` pointing outside this origin is dropped; the token is never written to storage. Satisfies: FR-041.
- [ ] T142 [P] [US8] Create `web/tests/support/mock-papyrus.ts` (OAuth 2.1 authorize and token endpoints, JWKS). Satisfies: FR-041.
- [ ] T143 [US8] Create `web/lib/auth/pkce.ts`, `session.ts` (token in memory), `redirect.ts` (same-origin `next` sanitizer) and `web/app/owner/layout.tsx` (guard; strict CSP for owner pages). Satisfies: FR-041, FR-036.
- [ ] T144 [US8] Operator gate: Papyrus OAuth client registration and ES256 signing keys (papyrus-home job); record the client id and JWKS URL in the worker and API config, never in the repo. Satisfies: none (infrastructure; see Why).
- [ ] T145 [US8] Remove `test.fixme` from `web/tests/e2e/j7.spec.ts` and make it pass. Satisfies: SC-016.

### Ticket 33: Screen: auth-callback

**Why:** The sign-in return page handles success, denial and errors without exposing tokens (ADR 0017; `docs/ui/05-screens/auth-callback.md`).

**Tasks:** T146, T147, T190 (3 tasks) | **Risk tier:** T2 (`web/app/owner/`) | **Release:** R2 | **Depends on:** Ticket 32

- [ ] T146 [US8] Write failing `web/tests/ui/auth-callback.spec.ts` first, one test per cell named exactly by its id: `auth-callback.ideal`, `auth-callback.empty`, `auth-callback.loading`, `auth-callback.error-network`, `auth-callback.signed-out`, `auth-callback.partial`, `auth-callback.error-validation`, `auth-callback.permission-denied-guest`, `auth-callback.permission-denied-user`, `auth-callback.offline`, `auth-callback.extreme-content`. Satisfies: FR-041, SC-003.
- [ ] T190 [P] [US8] Write failing `web/tests/e2e/owner-callback-state.spec.ts` first against the mock Papyrus server: a callback with a mismatched OAuth `state`, a failing PKCE verifier exchange, or an IdP `error` parameter shows the "sign in again" message, stores no token and does not redirect (`test_callback_state_mismatch_rejected`). Satisfies: FR-061.
- [ ] T147 [US8] Create `web/app/owner/callback/page.tsx` (code exchange with PKCE, redirect to the sanitized `next`, ErrorState for denial and network errors; validates `state` and the PKCE verifier). Satisfies: FR-041, FR-061.

**Checkpoint**: US8 independently testable: 401 and 403 cases and the redirect.

---

## Phase 10: User Story 6 - Change a parameter, run, publish (P3, R2) (J-5)

**Purpose and goal**: Goal: runs API, worker, publish pipeline, owner panel and run screens. Independent test: with a test JWKS and a stub deploy command, sign in as owner, start a run, open it, compare statuses, publish, see the new run id on a signed-out load.

### Ticket 34: Runs API and database

**Why:** The owner starts a run with checked parameters; an identical run returns the existing id (ADR 0015; FR-037, FR-038, FR-039, FR-020; contracts/api.md).

**Tasks:** T148 to T151 (4 tasks) | **Risk tier:** T2 (`safetycase/api/`) | **Release:** R2 | **Depends on:** Ticket 31, Ticket 11

- [ ] T148 [P] [US6] Write `web/tests/e2e/j5.spec.ts` first, marked `test.fixme` until the owner-run screen ticket: owner signs in, sets threshold 0.99, starts a run, opens it, compares statuses, publishes, and a signed-out load shows the new run id; 6 steps. Satisfies: FR-040, SC-016.
- [ ] T149 [US6] Write failing `tests/api/test_runs.py` first: 422 `fields` naming every out-of-range value, one case per field and boundary (threshold, spreads count and values, mu_sd, tau_scale, seed), and no run started (FR-037); 202 `{run_id, job_id}` for new parameters; 200 `{run_id}` for an identical run (same parameters and commit SHA); 409 when busy (`test_busy_returns_409`); a failed run is replaced on retry; `GET /runs` returns the newest 100; `GET /runs/{id}` returns parameters, results, statuses, SHA and timestamp plus the comparison with the published run (FR-038, FR-039); 404 for an unknown id. Satisfies: FR-037, FR-038, FR-039, FR-020.
- [ ] T150 [P] [US6] Create `safetycase/api/db.py` and `safetycase/api/migrations/001_init.sql` (additive; tables `runs`, `jobs`, `publications`; data-model.md `runs.state`, `jobs.kind`, `jobs.state`, `publications.snapshot_sha256`). Satisfies: FR-038.
- [ ] T151 [P] [US6] Create `safetycase/api/runs.py` (validation via `safetycase/model/params.py`; run id via the FR-020 function; writes job rows only and never starts a subprocess). Satisfies: FR-037, FR-038, FR-039, FR-020.

### Ticket 35: Host worker: jobs, runs, orphans, timeout

**Why:** The API only writes job rows; a separate worker runs the model on pinned code so the Cloudflare token never sits in the API container (ADR 0010, challenge T3; plan Threat model).

**Tasks:** T152, T153, T188 (3 tasks) | **Risk tier:** T2 (`deploy/`) | **Release:** R2 | **Depends on:** Ticket 34

- [ ] T152 [US6] Write failing `tests/worker/test_worker.py` first: the worker takes a queued job, exports the ref from `origin` with `git archive` into a temp directory (`test_worker_exports_ref`), runs `safetycase run` as a subprocess, stores parameters, results, claim statuses, git SHA and timestamp by run id (FR-038); a run past 180 s is killed; rows still `running` at start-up become `failed: interrupted` (`test_orphan_marked_failed`); every run logs `sub`, run_id and commit SHA, never a token (`test_audit_line_per_job`, `test_logs_contain_no_token`). Satisfies: FR-038.
- [ ] T188 [P] [US6] Write failing `tests/worker/test_diagnostics.py`: a run whose diagnostics fail is retried once, then stored as `failed: diagnostics`; `POST /runs/{id}/publish` on it returns 409 and the published run is unchanged. Satisfies: FR-059.
- [ ] T153 [US6] Create `safetycase/worker/main.py`, `jobs.py`, `export.py`. Satisfies: FR-038.

### Ticket 36: Publish pipeline: rebuild, deploy, verify, roll back

**Why:** Publishing rebuilds the public snapshot from the latest release tag plus a stored run, never re-running the model, and the live hash must match (ADR 0011, 0015; FR-040).

**Tasks:** T154 to T157 (4 tasks) | **Risk tier:** T2 (`safetycase/api/`, `deploy/`) | **Release:** R2 | **Depends on:** Ticket 35, Ticket 21, Ticket 25, Ticket 29

- [ ] T154 [P] [US6] Write failing `tests/api/test_publish.py` first: `POST /runs/{id}/publish` returns 202 `{job_id}`; 409 when the run is not on the latest release tag (`test_publish_requires_release_run`); an invalid snapshot is rejected before deploy (`test_publish_rejects_invalid_snapshot`); `GET /jobs/{id}` returns `{state, log_tail}`; only the owner may publish. Satisfies: FR-040, FR-035, FR-036.
- [ ] T155 [P] [US6] Write failing `tests/worker/test_publish.py`: with `SAFETY_DEPLOY_CMD` stubbed, the worker rebuilds from the latest release tag plus the stored results without sampling, deploys, compares the live `snapshot.json` sha256 with the recorded one and, on mismatch, runs `wrangler rollback` and marks the job `failed` (`rollback`); a tag without a green gate is refused; the snapshot is kept at `snapshots/<run_id>.json`; a `publications` row is written. Satisfies: FR-040, FR-057, FR-058.
- [ ] T156 [P] [US6] Write failing `web/tests/e2e/owner-publish.spec.ts`: after publish with the stub deploy, a signed-out load shows the new run id within 5 minutes. Satisfies: FR-040.
- [ ] T157 [US6] Create `safetycase/api/publish.py` and `safetycase/worker/publish.py` (reuse `safetycase/site.py`). Satisfies: FR-040.

### Ticket 37: Deploy services: API and worker compose

**Why:** Two compose services keep the Cloudflare token out of the API container and protect Librarian on the shared box (plan Complexity Tracking, Threat model; ADR 0008).

**Tasks:** T158 to T160 (3 tasks) | **Risk tier:** T2 (`deploy/`) | **Release:** R2 | **Depends on:** Ticket 35, Ticket 31

- [ ] T158 [US6] Write failing `tests/deploy/test_compose.py` first: the token appears only in the worker service environment and file mode 600; `cpus` and `mem_limit` set on both services; no service or volume name starts with `sme_` or `sme-` or `arch-`; `safety_api` listens only on the tunnel network. Satisfies: SC-005, SC-014.
- [ ] T159 [US6] Create `deploy/compose.yaml`, `deploy/Dockerfile.api`, `deploy/Dockerfile.worker`, `deploy/.env.example`, `deploy/README.md` (runbook: previous image tag plus `runs.db` copy as rollback; copy the database aside before migrating). Satisfies: SC-005.
- [ ] T160 [US6] Operator gate: approve tunnel `safety` and the CNAME `safety-api.papyrus-ai.net`; approve the Cloudflare rate-limiting rule for the API; Claude deploys by hand on the box after R2 gates. Satisfies: none (infrastructure; see Why).

### Ticket 38: Screen: owner-panel

**Why:** The control panel is where J-5 starts: change parameters, start a run, see runs and reach the draft (FR-037, FR-038; `docs/ui/05-screens/owner-panel.md`).

**Tasks:** T161 to T164 (4 tasks) | **Risk tier:** T2 (`web/app/owner/`) | **Release:** R2 | **Depends on:** Ticket 34, Ticket 32, Ticket 07

- [ ] T161 [US6] Write failing `web/tests/ui/owner-panel.spec.ts` first, one test per cell named exactly by its id: `owner-panel.ideal`, `owner-panel.empty`, `owner-panel.loading`, `owner-panel.error-network`, `owner-panel.signed-out`, `owner-panel.partial`, `owner-panel.error-validation`, `owner-panel.error-busy`, `owner-panel.permission-denied-guest`, `owner-panel.permission-denied-user`, `owner-panel.offline`, `owner-panel.extreme-content`. Satisfies: FR-037, FR-035, FR-036, SC-003.
- [ ] T162 [P] [US6] Generate `web/lib/params.generated.ts` from `safetycase/model/params.py` with `scripts/gen_params_ts.py`, with a drift test in `tests/test_params_ts_drift.py`; client range checks mirror the API. Satisfies: FR-037.
- [ ] T163 [P] [US6] Create `web/components/owner/ParameterForm.tsx`, `Field.tsx`, `RunList.tsx` and `web/lib/api.ts` (API client imported by owner pages only). Satisfies: FR-037, FR-038.
- [ ] T164 [US6] Create `web/app/owner/page.tsx` (form 5/12 and RunList 7/12 at 1280, one column at 375; 422 `fields` mapped onto fields; 409 busy Notice). Satisfies: FR-037, FR-038.

### Ticket 39: Screen: owner-run

**Why:** The run page compares each claim's status with the published run and publishes after confirmation (FR-039, FR-040; `docs/ui/05-screens/owner-run.md`).

**Tasks:** T165 to T168 (4 tasks) | **Risk tier:** T2 (`web/app/owner/`) | **Release:** R2 | **Depends on:** Ticket 38, Ticket 36

- [ ] T165 [US6] Write failing `web/tests/ui/owner-run.spec.ts` first, one test per cell named exactly by its id: `owner-run.ideal`, `owner-run.empty`, `owner-run.loading`, `owner-run.error-network`, `owner-run.signed-out`, `owner-run.partial`, `owner-run.error-validation`, `owner-run.error-failed`, `owner-run.error-notfound`, `owner-run.publishing`, `owner-run.published`, `owner-run.permission-denied-guest`, `owner-run.permission-denied-user`, `owner-run.offline`, `owner-run.extreme-content`. Satisfies: FR-039, FR-040, SC-003.
- [ ] T166 [P] [US6] Create `web/components/owner/CompareTable.tsx` (per claim: status in this run, status in the published run, difference marked with the word "changed" and colour) and `PublishDialog.tsx` (AlertDialog; focus to Cancel on open, back to the Publish button on close, Escape cancels). Satisfies: FR-039, FR-040.
- [ ] T167 [US6] Create `web/app/owner/runs/[run_id]/page.tsx` with `generateStaticParams` returning one placeholder and `web/public/_redirects` rewriting `/owner/runs/*` to that page (200), since run ids are unknown at build; the page reads the id client-side. Satisfies: FR-039, FR-040.
- [ ] T168 [US6] Remove `test.fixme` from `web/tests/e2e/j5.spec.ts` and make it pass in 6 steps. Satisfies: SC-016.

**Checkpoint**: US6 independently testable with test JWKS and stub deploy.

---

## Phase 11: User Story 7 - What changed in the draft since the last release (P3, R2) (J-6)

**Purpose and goal**: Goal: the diff and the draft view. Independent test: build two case versions and diff them; open the draft view against the latest release tag.

### Ticket 40: Draft diff between two case versions

**Why:** Change control: the diff lists claims added, removed and text-changed, defeaters opened and closed and the change in each coverage measure (FR-042; S1 seam).

**Tasks:** T169 to T171 (3 tasks) | **Risk tier:** T1 | **Release:** R2 | **Depends on:** Ticket 21

- [ ] T169 [P] [US7] Write `web/tests/e2e/j6.spec.ts` first, marked `test.fixme` until the draft screen ticket: owner opens the panel then the draft in 2 steps. Satisfies: FR-043, SC-016.
- [ ] T170 [P] [US7] Write failing `tests/case/test_diff.py` first, one fixture pair per item: claim added, claim removed, claim text changed, defeater opened, defeater closed, change in argument coverage, in ODD coverage and in defeater coverage. Satisfies: FR-042.
- [ ] T171 [US7] Create `safetycase/case/diff.py` and wire `safetycase diff <refA> <refB>` in `safetycase/cli.py`. Satisfies: FR-042.

### Ticket 41: Draft endpoint and screen: owner-draft

**Why:** The owner sees what changed on main since the last release before cutting a new one (FR-043; contracts/api.md `GET /draft`; `docs/ui/05-screens/owner-draft.md`).

**Tasks:** T172 to T175 (4 tasks) | **Risk tier:** T2 (`safetycase/api/`, `web/app/owner/`) | **Release:** R2 | **Depends on:** Ticket 40, Ticket 31, Ticket 32, Ticket 07

- [ ] T172 [P] [US7] Write failing `tests/api/test_draft.py` first: `GET /v1/draft` returns the diff from main to the latest release tag for the owner, 401 and 403 otherwise; with no release tag it returns 404 `no_release_tag` (FR-056). Satisfies: FR-043, FR-056, FR-035, FR-036.
- [ ] T173 [P] [US7] Write failing `web/tests/ui/owner-draft.spec.ts`, one test per cell named exactly by its id: `owner-draft.ideal`, `owner-draft.empty`, `owner-draft.loading`, `owner-draft.error-network`, `owner-draft.signed-out`, `owner-draft.partial`, `owner-draft.error-validation`, `owner-draft.permission-denied-guest`, `owner-draft.permission-denied-user`, `owner-draft.offline`, `owner-draft.extreme-content`, `owner-draft.no-release-tag` (microcopy key `draft.norelease`: "No release yet, so there is nothing to compare against"). Satisfies: FR-043, FR-056, SC-003.
- [ ] T174 [P] [US7] Create `safetycase/api/draft.py` and `web/components/owner/DiffList.tsx` (words "added", "removed", "changed", "opened", "closed"). Satisfies: FR-043, FR-042.
- [ ] T175 [US7] Create `web/app/owner/draft/page.tsx` (404 `no_release_tag` shows the Notice `draft.norelease` and the case's claims link); remove `test.fixme` from `web/tests/e2e/j6.spec.ts` and make it pass in 2 steps. Satisfies: FR-043, SC-016.

**Checkpoint**: US7 independently testable: diff fixtures and draft view.

---

## Phase 12: R2 release hardening

**Purpose and goal**: Security matrix, bundle secrets, ASVS 5.0 L1 (V2, V4, V5), owner-page accessibility and journey budgets.

### Ticket 42: R2 security and release gates

**Why:** R2 exposes write paths, so the whole auth matrix, the bundle and the ASVS 5.0 L1 controls (V2, V4, V5) are checked together before deploy (SC-005, SC-014; FR-035, FR-036; plan Threat model, Constitution VI).

**Tasks:** T176 to T180 (5 tasks) | **Risk tier:** T2 (`safetycase/api/`, `web/app/owner/`, `deploy/`) | **Release:** R2 | **Depends on:** Ticket 39, Ticket 41, Ticket 37, Ticket 33

- [ ] T176 [P] Write failing `tests/api/test_security_matrix.py` first: every owner route in `contracts/api.md` crossed with each of none, expired, bad signature, wrong `iss`, wrong `aud`, `alg` none, HS256 (401) and a valid non-owner (403); each leaves `runs`, `jobs` and `publications` unchanged. Satisfies: FR-035, FR-036.
- [ ] T177 [P] Write failing `web/tests/e2e/bundle-secrets.spec.ts`: gitleaks on the repository and on `web/out` reports zero findings and the client bundle contains no API secret or service key (only public `NEXT_PUBLIC_*` values). Satisfies: SC-005.
- [ ] T178 [P] Write failing `web/tests/e2e/a11y-owner.spec.ts` and `web/tests/e2e/journeys-r2.spec.ts`: owner pages have zero serious or critical axe violations at 375x667 and 1280x800; J-5 in 6 steps, J-6 in 2, J-7 in 1. Satisfies: SC-003, SC-016.
- [ ] T179 Create `docs/i2p/j001-av-safety-case/asvs-owner-l1.md`: OWASP ASVS 5.0 Level 1 review (V2, V4, V5) of the owner API and auth, each control mapped to a test or an accepted gap; run osv-scanner and record results. Satisfies: SC-014.
- [ ] T180 Operator gate: confirm the R2 deploy of `safety_api` and `safety_worker` on the box (after `df -h /` shows more than 10 GB free) and the Papyrus OAuth client registration. Satisfies: none (infrastructure; see Why).

**Checkpoint**: R2 deployed on the box after operator approval.

---

## Phase 13: Cross-job ticket

**Purpose and goal**: Work in another repo (papyrus-home). Starts only after R1 is live.

### Ticket 43: Cross-job: Papyrus card in papyrus-home

**Why:** The operator wants the project listed on the Papyrus site (papyrus-home) once R1 is live; this is a ticket in another repo, with screenshots the operator approves (papyrus-home#42 brand rules).

**Tasks:** T181 to T182 (2 tasks) | **Risk tier:** T1 | **Release:** R1 | **Depends on:** Ticket 29, Ticket 30

- [ ] T181 Capture 1280x800 and 375x667 screenshots of the live R1 home page and Argument page into `docs/i2p/j001-av-safety-case/card/shots/`; operator approves the screenshots before they are used. Satisfies: none (infrastructure; see Why).
- [ ] T182 In Akamel01/papyrus-home, add the project card (title, one-line description with "illustrative case on public data", link to safety-argument.papyrus-ai.net, approved screenshots) at the path the repo's README names for cards; open a pull request there and link it to this feature; no company logos, no AI wording. Satisfies: none (infrastructure; see Why).

**Checkpoint**: card merged in papyrus-home.

---

## Phase 14: R3 - STPA slice (deferred, no tasks)

**Purpose and goal**: Deferred: a developed STPA slice on the architectural or behavioral branch (FR-052, ADR 0022). Not specified further in spec.md; the target branch is chosen at R3 planning (FR-052). No tickets until then.

No tickets.

---

## Dependencies and execution order

Ticket graph (a ticket starts when everything it depends on has merged):

| Ticket | Title | Phase | Tier | Depends on |
|---|---|---|---|---|
| 00 | Walking skeleton: package, gate, CI, static stub, deploy stub | setup | T2 | none |
| 01 | UI prototype half of ticket 0 (U6): fixture shell with a ?state= switch per matrix cell | setup | T2 | 00 |
| 02 | Snapshot schema contract (reviewed before any viewer task) | found | T1 | 00 |
| 03 | UI shell and theme | found | T1 | 00, 01, 02 |
| 04 | Wire the UI gate into scripts/gate.sh (orchestrator) | found | T2 | 03 |
| 05 | UI primitives | found | T1 | 03 |
| 06 | UI patterns: argument tree, detail panel, view switch | found | T1 | 05 |
| 07 | UI patterns: data rows, results table, ledger, coverage | found | T1 | 05 |
| 08 | Case schema and well-formedness checker | us1 | T1 | 00, 02 |
| 09 | Shipped case and defeaters (operator-owned content) | us1 | T1 | 08 |
| 10 | Sourced inputs and SGO fixture | us1 | T1 | 00 |
| 11 | Hierarchical model, summaries and run identity (operator-reviewed) | us1 | T1 | 10 |
| 12 | Model validation and baseline run (box only, slow) | us1 | T1 | 11 |
| 13 | Claim status rule and causes | us1 | T1 | 08 |
| 14 | Miles needed (planning approximation) | us1 | T1 | 13 |
| 15 | Snapshot assembly (S1 seam) | us1 | T1 | 02, 13, 14, 10, 09 |
| 16 | Screen: home | us1 | T1 | 15, 06, 07, 04 |
| 17 | Screen: argument (GSN view) | us1 | T1 | 16 |
| 18 | Screen: claim | us1 | T1 | 17 |
| 19 | Screens: methodology and sources | us1 | T1 | 16 |
| 20 | Phone headline and static-only guarantees | us2 | T1 | 16, 18, 19 |
| 21 | Defeater ledger, m|n and coverage | us3 | T1 | 15, 09 |
| 22 | Screen: confidence | us3 | T1 | 21, 16 |
| 23 | Walkthrough check and rendering | us3 | T1 | 21 |
| 24 | Screen: argument (CAE view) | us4 | T1 | 17 |
| 25 | Standards catalogue, x-std resolution and matrices | us5 | T1 | 15, 08 |
| 26 | Standards catalogue content and x-std on the case (operator checks) | us5 | T1 | 25, 09 |
| 27 | Screen: standards | us5 | T1 | 26, 16 |
| 28 | R1 cross-cutting gates: accessibility, performance, browsers, traceability | r1 | T1 | 20, 22, 24, 27, 23 |
| 29 | R1 production deploy: CSP, site publish and rollback | r1 | T2 | 28 |
| 30 | R1 stage-11 judges and operator review | r1 | T1 | 29 |
| 31 | Owner API skeleton and JWT verification | us8 | T2 | 00, 11 |
| 32 | Web auth client and owner redirect | us8 | T2 | 31, 03 |
| 33 | Screen: auth-callback | us8 | T2 | 32 |
| 34 | Runs API and database | us6 | T2 | 31, 11 |
| 35 | Host worker: jobs, runs, orphans, timeout | us6 | T2 | 34 |
| 36 | Publish pipeline: rebuild, deploy, verify, roll back | us6 | T2 | 35, 21, 25, 29 |
| 37 | Deploy services: API and worker compose | us6 | T2 | 35, 31 |
| 38 | Screen: owner-panel | us6 | T2 | 34, 32, 07 |
| 39 | Screen: owner-run | us6 | T2 | 38, 36 |
| 40 | Draft diff between two case versions | us7 | T1 | 21 |
| 41 | Draft endpoint and screen: owner-draft | us7 | T2 | 40, 31, 32, 07 |
| 42 | R2 security and release gates | r2 | T2 | 39, 41, 37, 33 |
| 43 | Cross-job: Papyrus card in papyrus-home | cross | T1 | 29, 30 |

- Phase 1 blocks everything. Within it, Ticket 01 depends on Ticket 00.
- Ticket 02 (snapshot schema) must be reviewed and merged before any viewer ticket; pipeline tickets (case check, inputs, model) can start as soon as Ticket 00 merges.
- Phase 2 UI tickets run in the order shell, primitives, patterns; the orchestrator wires the UI gate into `scripts/gate.sh` right after the shell merges.
- US1 and US2 are both P1; US2's checks need the US1 screens. US3 and US4 are P2 and independent of each other. US5 needs the assemble ticket and the case.
- R2 phases (US8, US6, US7) start only after the R1 phase; US8 (auth) comes first because US6 and US7 depend on it. The publish ticket reuses the site publish code from the R1 deploy ticket.
- The cross-job ticket starts only after R1 is live and the screenshots are approved.
- At most 4 tickets run concurrently (factory default); file areas must not overlap within a wave.

### Parallel opportunities (waves of disjoint file areas)

- After Ticket 00: Ticket 01 (`web/app/`, `web/tests/prototype/`), Ticket 02 (`schema/`, `tests/schema/`), and the pipeline starters case check, inputs (`safetycase/case/`, `safetycase/inputs/`, `data/`).
- After the patterns: screen tickets for methodology and sources, argument, and home touch separate route folders and can run in parallel once the assemble ticket has merged.
- US3 pipeline (`safetycase/case/ledger.py`) and US5 engine (`safetycase/standards/`) touch different modules; both edit `safetycase/snapshot.py`, so merge them in order.

```text
# Example: launch the disjoint test-writing tasks of Ticket 03 together
Task: Write failing tests/schema/test_snapshot_schema.py
Task: Create tests/fixtures/snapshot.full.json, snapshot.empty.json, snapshot.partial.json
Task: Create web/lib/snapshot.types.ts and web/lib/snapshot.ts
```

## Implementation strategy

1. **MVP = R1's P1 slice**: Phases 1, 2 and 3 (US1), then Phase 4 (US2). Validate US1 on the built site at 1280x800 and US2 at 375x667; deploy the stub, not production.
2. **Incremental**: add US3 and US4 (P2), then US5 (Standards); each phase ends at its checkpoint with the gate green. R1 hardening then the R1 production deploy (operator approves DNS).
3. **R2** only after R1 is live: auth boundary first (US8), then runs and publish (US6), then the draft (US7), then R2 hardening and a hand deploy on the box.
4. **R3** (STPA slice) is deferred with no tasks.
5. The operator gates (claims text and stats code review, UL 4600 Ed. 3 numbering, ISO 26262-2 and ISO 21448 checks, DNS, Papyrus OAuth client, rate-limit rule, screenshots) never block unrelated tickets; they are listed in each ticket and in the checklists.
6. Before each build wave, `/speckit-analyze` must report no CRITICAL finding (Constitution V).

## Matrix cell coverage (UI)

Every cell id in `docs/ui/05-screens/matrix.csv` is a named test in the ticket shown.

| Screen | Cells | Test file | Ticket |
|---|---|---|---|
| home | 10 | `web/tests/ui/home.spec.ts` | 16 |
| argument-gsn | 10 | `web/tests/ui/argument-gsn.spec.ts` | 17 |
| argument-cae | 10 | `web/tests/ui/argument-cae.spec.ts` | 24 |
| claim | 10 | `web/tests/ui/claim.spec.ts` | 18 |
| confidence | 10 | `web/tests/ui/confidence.spec.ts` | 22 |
| methodology | 10 | `web/tests/ui/methodology.spec.ts` | 19 |
| sources | 10 | `web/tests/ui/sources.spec.ts` | 19 |
| standards | 10 | `web/tests/ui/standards.spec.ts` | 27 |
| owner-panel | 12 | `web/tests/ui/owner-panel.spec.ts` | 38 |
| owner-run | 15 | `web/tests/ui/owner-run.spec.ts` | 39 |
| owner-draft | 12 | `web/tests/ui/owner-draft.spec.ts` | 41 |
| auth-callback | 11 | `web/tests/ui/auth-callback.spec.ts` | 33 |
| total | 130 | | |

## Coverage: FR and SC to tasks

| Id | Tasks |
|---|---|
| FR-001 | T046, T047, T049 |
| FR-002 | T046, T048, T049 |
| FR-003 | T046, T048, T049 |
| FR-004 | T046, T048, T049 |
| FR-005 | T046, T048, T049 |
| FR-006 | T001, T003, T053 |
| FR-007 | T050, T051 |
| FR-008 | T050, T051, T079, T080 |
| FR-009 | T050, T051 |
| FR-010 | T050, T051 |
| FR-011 | T019, T020, T073, T074, T102, T103, T104 |
| FR-012 | T019, T020, T021, T022, T055, T056, T058, T062, T073, T074, T075, T077, T084, T086, T122 |
| FR-013 | T025, T028, T076, T078, T082, T117 |
| FR-014 | T059, T061, T062 |
| FR-015 | T032, T036, T068, T070 |
| FR-016 | T069, T070 |
| FR-017 | T071, T072, T082, T097 |
| FR-018 | T055, T057 |
| FR-019 | T055, T058 |
| FR-020 | T059, T060, T062, T067, T149, T151 |
| FR-021 | T052, T093, T094, T095 |
| FR-022 | T019, T020, T032, T036, T093, T094, T095, T097 |
| FR-023 | T019, T020, T022, T073, T074, T093, T095 |
| FR-024 | T042, T044, T093, T094, T097 |
| FR-025 | T042, T044, T093, T094, T097 |
| FR-026 | T042, T044, T093, T094, T097 |
| FR-027 | T050, T052 |
| FR-028 | T076, T078, T087, T091 |
| FR-029 | T038, T039, T040, T045, T079, T080, T081, T082 |
| FR-030 | T040, T042, T043, T045, T073, T081, T082 |
| FR-031 | T073, T084, T085, T086 |
| FR-032 | T042, T044, T092, T096, T097 |
| FR-033 | T038, T041, T102, T103, T104 |
| FR-034 | T088, T090 |
| FR-035 | T138, T139, T140, T154, T161, T172, T176, T183 |
| FR-036 | T138, T140, T143, T154, T161, T172, T176 |
| FR-037 | T149, T151, T161, T162, T163, T164 |
| FR-038 | T149, T150, T151, T152, T153, T163, T164 |
| FR-039 | T149, T151, T165, T166, T167 |
| FR-040 | T010, T127, T129, T148, T154, T155, T156, T157, T165, T166, T167 |
| FR-041 | T137, T141, T142, T143, T146, T147 |
| FR-042 | T170, T171, T174 |
| FR-043 | T169, T172, T173, T174, T175 |
| FR-044 | T099, T100, T101 |
| FR-045 | T106, T109, T111, T113 |
| FR-046 | T019, T020, T106, T109, T110 |
| FR-047 | T105, T107, T109, T112, T115, T117, T118 |
| FR-048 | T019, T020, T107, T109, T113, T115, T116, T117 |
| FR-049 | T019, T107, T108, T115, T116, T117 |
| FR-050 | T019, T108, T109, T112, T115, T117 |
| FR-051 | T107, T109, T114, T117 |
| FR-052 | T050, T051 |
| FR-053 | T020, T074, T110, T112, T113, T114 |
| FR-054 | T126, T128, T129 |
| FR-055 | T140, T183 |
| FR-056 | T129, T172, T173, T175, T184 |
| FR-057 | T129, T155, T157, T185 |
| FR-058 | T129, T155, T186 |
| FR-059 | T187, T188 |
| FR-060 | T140, T189 |
| FR-061 | T147, T190 |
| SC-001 | T064, T067 |
| SC-002 | T061, T065, T067 |
| SC-003 | T009, T024, T029, T030, T031, T032, T038, T042, T076, T079, T081, T084, T096, T102, T115, T120, T135, T146, T161, T165, T173, T178 |
| SC-004 | T089, T090, T127 |
| SC-005 | T005, T006, T129, T158, T159, T177 |
| SC-006 | T055, T056, T073, T122 |
| SC-007 | T131, T132 |
| SC-008 | T131, T133 |
| SC-009 | T131, T134 |
| SC-010 | T030, T031, T124 |
| SC-011 | T066, T067 |
| SC-012 | T088, T090, T126, T128 |
| SC-013 | T009, T123 |
| SC-014 | T125, T158, T179 |
| SC-015 | T116 |
| SC-016 | T012, T013, T045, T083, T087, T092, T098, T103, T105, T119, T121, T137, T145, T148, T168, T169, T175, T178 |

## Notes

- Task count: 190 across 44 tickets (Ticket 00 to 43). Tests first: each ticket's failing-test tasks precede its implementation tasks.
- `[P]` is marked only on tasks that touch disjoint files within their ticket.
- Spec gaps found while planning are listed in `checklists/requirements.md`, `security.md`, `ux.md` and `standards-trace.md`; defaults taken in tasks are called out in the task text.
