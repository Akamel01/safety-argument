# Research 12: GitHub spec-kit, and how it fits j001

Read 2026-12-08, all from github.com / raw.githubusercontent.com (primary). Release read: **v1.4.9, dated 08 Dec (year not on page; `main` is 1.4.10.dev0)**. Licence: **MIT**. Python >= 3.11, uv. Nothing was installed or run.

Warning: spec-kit changed a lot since the 0.0.x era most blog posts describe. Commands are now skills (`/speckit-*`), git branching is an optional extension, `--ai` became `--integration`, a `converge` command exists, and `.specify/feature.json` tracks the active feature. Sources below are `main` at the read date; `docs/reference/` there is only agentic-* and authentication pages.

## 1. What it is, install, what init writes

- Spec-driven development toolkit: CLI `specify` (PyPI `specify-cli`) plus templates, command prompts and scripts that turn a coding agent into a spec -> plan -> tasks -> implement pipeline.
- Install (docs/installation.md, docs/install/one-time.md):
  - pinned: `uv tool install specify-cli --from git+https://github.com/github/spec-kit.git@vX.Y.Z` (leading `v`)
  - PyPI: `uv tool install specify-cli` / `pipx` / `pip`
  - one-shot: `uvx --from git+https://github.com/github/spec-kit.git@vX.Y.Z specify init --here --integration claude`
- `specify init` writes (docs scattered; confirmed pieces): shared `.specify/` (templates, `scripts/{bash,powershell,python}/`, `memory/constitution.md`, `init-options.json`, `extensions.yml`, later `feature.json`), plus per-agent files. For Claude Code: `.claude/skills/speckit-<command>/SKILL.md` and event handlers merged into `.claude/settings.json` (opt out with `--integration-options="--events false"`). Existing project can also use `specify integration install claude`.
- Existing repo: `specify init --here --force --integration claude`. Docs say `--force` "may replace files at conflicting managed paths" and the paths are not listed. Advice: clean branch and baseline commit, review the diff. Installs/upgrades detect modified files and block overwrite unless `--force`. So not a guaranteed no-overwrite; `.claude/settings.json` is the collision risk for us.
- Wheel bundles templates, scripts, extensions (git, agent-context, assess, bug, github), workflows, presets (lean, constitution-sync) and catalog snapshots, so core init works offline.

## 2. Commands, order, reads/writes, layout

Order: constitution (once) -> specify -> [clarify] -> plan -> [checklist] -> tasks -> [analyze] -> implement -> converge (repeat implement/converge until "Converged"). Extras: bug extension (`bug-assess/fix/test`, `.specify/bugs/`), assess extension (`assess-intake..decide`, `.specify/assessments/`), `taskstoissues` (git/github extension hook name seen; not read in detail).

| Command | Reads | Writes |
|---|---|---|
| constitution | template, repo evidence | `.specify/memory/constitution.md` (semver, Sync Impact Report comment) |
| specify | description, constitution, spec template | `specs/<NNN>-<slug>/spec.md`, `checklists/requirements.md`, `.specify/feature.json` |
| clarify | spec, constitution | spec edits: `## Clarifications / ### Session YYYY-MM-DD`, max 5 questions, one at a time |
| plan | spec, constitution, plan template | `plan.md`, `research.md`, `data-model.md`, `contracts/*` (only if external interfaces), `quickstart.md` |
| checklist | spec/plan/tasks | `checklists/<domain>.md` (CHK ids; "unit tests for requirements", never marks done) |
| tasks | plan, spec (+ optional data-model, contracts, research) | `tasks.md` |
| analyze | spec, plan, tasks, data-model, constitution | nothing (read-only report) |
| implement | tasks, plan, others; stops if checklists unchecked | code; ticks `[X]` in tasks.md; writes ignore files |
| converge | spec, plan, tasks, source | appends `## Phase N: Convergence` to tasks.md only |

- Layout: `specs/NNN-feature/{spec.md, plan.md, research.md, data-model.md, contracts/, quickstart.md, tasks.md, checklists/}`.
- Numbering: `feature_numbering` in `.specify/init-options.json`: sequential `001-` or timestamp. Spec dir name is independent of branch name.
- Branches (git extension, `specify extension add git`): default `{number}-{slug}`, tokens `{author} {app} {number} {slug}`, final segment must start `{number}-`, `branch_prefix` shorthand. Override with `GIT_BRANCH_NAME`; override spec dir with `SPECIFY_FEATURE_DIRECTORY`. Without git, dirs still created.

## 3. Template rules that matter

- spec-template: user stories ordered by priority P1/P2/P3, each independently testable (P1 alone = MVP), with "Why this priority", "Independent Test", Given/When/Then scenarios; Edge Cases as questions; **FR-001..** ("System MUST"); **SC-001..** measurable and technology-agnostic; Key Entities; Assumptions. `[NEEDS CLARIFICATION: q]` instead of guessing, at most 3 per spec, ranked scope > security/privacy > UX > technical. Spec validated against a quality checklist up to 3 loops. Spec says what/why, never how.
- plan-template: Technical Context, **Constitution Check** gate before Phase 0 and re-run after Phase 1 (unjustified violation = ERROR), project-structure options, **Complexity Tracking** table for violations.
- tasks-template: `- [ ] T001 [P] [US1] description with exact file path`. Phases: Setup, Foundational (blocks all), one phase per user story by priority, Polish. `[P]` = different files, no pending dependency. Tests optional, only if spec asks; when present, written first and must fail. Checkpoint per story. Constrained `data-model.md` fields must be cited as `Entity.field` in a task.
- analyze passes: duplication, ambiguity, underspecification, constitution alignment, coverage gaps (requirement with no task, task with no requirement, success criteria absent from tasks), inconsistency (terminology drift, entity mismatch, ordering). Severity CRITICAL..LOW, max 50 findings, constitution violations always CRITICAL. Never edits.

## 4. Brownfield

Official page docs/how-to/existing-projects.md: branch + baseline commit, `init --here --force`, review diff, build the constitution from README, ADRs, contributing guide and CI ("principles that already hold", do not invent), then run specify on one bounded change. "Existing code stays implementation context"; do not document the whole system as the first feature. Each new spec describes the intended change, not existing behaviour. No formal docs-mapping procedure; community walkthroughs (.NET, Java, Go/React) and brownfield-bootstrap extensions are listed in the community section. Persistence page (docs/how-to/persisting-specs.md) offers four models: flow-back, flow-forward (keep dirs, new dir per change), living spec (spec.md is the contract; plan/tasks derivable), constitution-only; it is "a team convention", no CLI setting. **No configurable specs directory documented**; `specs/` is the default, `SPECIFY_FEATURE_DIRECTORY` overrides per feature. evolving-specs.md: when intent changes update spec -> plan -> tasks -> analyze -> implement -> converge; keep implementation rationale in ADRs. Issue search for custom specs dir/brownfield failed (socket error); not read.

## 5. Fit with our process

| spec-kit | Ours | Notes |
|---|---|---|
| constitution.md | CLAUDE.md "every number needs a source", FACTORY.md "Standing requirements", ADR 0001/0004/0005/0006, guardrails | Good fit: derive from these; gates for Constitution Check |
| spec.md stories P1/P2 | spec.md Journeys J-1..7 + "User stories" | J-n ~ stories; priority missing in ours |
| FR-### | AC-1..47 (EARS) | ACs are already the testable FRs; keep AC ids, do not renumber |
| SC-### | Non-functional targets, stage-11 validation | Map |
| [NEEDS CLARIFICATION] | spec review / egm / challenge.md | Equivalent stage-06 gate |
| plan.md + research.md + data-model.md + contracts/ + quickstart.md | plan.md (data model, API contracts sections), research/NN-*.md, ADRs | Ours is a superset (threat model, authz); research is numbered files, not one research.md |
| tasks.md | GitHub Issues (stage 07), opencode `/autoforge` | Main conflict |
| analyze | stage 06 challenge + checks/, AC homes table in plan | Overlaps; AC->ticket coverage is the useful add |
| converge | stage 10-12 review/verify | Overlaps |
| implement | opencode sessions (`opencode-orchestrate`) | Replaced by our dispatch |
| branch `001-feature` | issue-per-worktree opencode branches, `claude/...` | Conflict |

Conflicts: (1) tasks.md vs GitHub Issues with "Why" sections and standing requirements; spec-kit has `taskstoissues` so it can emit issues, but opencode needs our ticket format. (2) `/speckit-implement` would run inside Claude, contradicting the delegate-to-opencode rule. (3) `init --force` writes `.claude/settings.json` and `.claude/skills/`; this repo has `.claude/settings.json`, hooks and protected-paths (guardrails installed 2026-12-08). (4) `specs/001-*/` would duplicate `docs/i2p/j001-.../`, creating two sources of truth. (5) Our spec lives under factory job dirs, stage gates and risk tiers have no spec-kit counterpart. (6) Single feature: spec-kit is per-feature; ours is one big spec, so `specs/001-av-safety-case/` would be one huge spec; later features (J-8..) would fit it well.

### Recommendation: (b) by hand, with one cheap optional (c) step

Adopt the conventions without the CLI:
- Write `.specify/memory/constitution.md`-equivalent as a short `docs/constitution.md` (or section of CONTEXT.md) from FACTORY.md standing requirements and ADRs 0001/0004/0005/0006/0009; add "Constitution Check" lines to the stage-07 ticket template and to plan.md.
- In spec.md add P1/P2/P3 to journeys, and SC-ids to the non-functional targets; keep AC ids as the FR set. Mark open points `[NEEDS CLARIFICATION]`.
- Stage-07 tickets: one issue per task with `[P]`, story label (`US`/`J-n`), AC ids, exact file paths, tests-first, and our Why section; a generated coverage table (AC -> issue) replaces tasks.md. Do the `/analyze` coverage and consistency passes as a checklist at stage 07/10.
- Reason: spec-kit's value is its templates and gates, which we already have in stronger form (EARS ACs, STRIDE, ADRs, tiers). The CLI adds duplicate directories, an implement step that conflicts with opencode delegation, and overwrite risk to `.claude/`. Cost of manual adoption is near zero and reversible.
- (c) option for later features (J-8+): use `uvx ... init --here` on a throwaway branch, only if the operator wants the actual `/speckit-*` skills; map `SPECIFY_FEATURE_DIRECTORY` to `docs/i2p/<job>/` and use specify/clarify/plan/tasks/analyze, skip implement/converge, and run `taskstoissues`.
- (a) not recommended: migrating 47 ACs, plan and ADR links to `specs/001-av-safety-case/` costs rework and breaks references from ADRs and the dashboard.

## 6. Security of `specify init`

- Core init works from the bundled wheel (offline). The wheel itself comes from PyPI or `git+https://github.com/...` (network at install; `uvx --from git+...` clones the repo and builds it, running its build backend Hatchling). Pin a tag; `specify self check` is read-only.
- Writes only into the project dir (and `~/.specify/auth.json` only if you configure HTTP auth). Copies shell/PowerShell/Python scripts into `.specify/scripts/`; those scripts run later (not at init) when you invoke slash commands: `check-prerequisites`, `setup-plan`, `resolve-template`, git branch creation, `git init`/branch creation via the git extension (hooks in `.specify/extensions.yml`; mandatory hooks must run).
- Agent integration: skills added to `.claude/skills` and handlers added to `.claude/settings.json`: this changes agent behaviour and hooks; review it as a permission/config change. `--trust-integration` allows downloading and importing external adapter Python code; do not use it. Catalog URL env vars (`SPECKIT_CATALOG_URL` etc.) are trusted for installs; extension/preset community catalogs are "not audits". Catalog URLs must be HTTPS.
- Not verified: exact list of network calls during `init` (docs say it does not state them); I did not read `src/specify_cli`.

## Open questions for operator
1. OK with (b) by hand now, (c) only for later features?
2. Should spec priorities P1/P2/P3 be added to J-1..J-7 (a spec change; AC text untouched)?
3. Is it acceptable to put the constitution in `docs/` rather than `.specify/memory/`?
4. If CLI wanted: allow it to modify `.claude/settings.json`, which holds the guardrail hooks?
