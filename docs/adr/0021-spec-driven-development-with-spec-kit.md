# Spec-driven development with spec-kit; specs/001 is the source of truth

The project uses GitHub spec-kit v1.4.9, installed with `specify init --here --integration claude --script sh`, which adds `.specify/` and `.claude/skills/speckit-*`. A dry run showed that it changes no settings, hooks or branches, and its scripts make no network calls. Each feature lives in `specs/NNN-slug/`, containing:
- `spec.md`: P1–P3 user stories, FR-### and SC-### ids, and `[NEEDS CLARIFICATION]` markers.
- `plan.md`, with a Constitution Check.
- `research.md`, `data-model.md`, `contracts/` and `quickstart.md`.
- `tasks.md`, with `T###`, `[P]` and `[US#]` markers and tests first.
- `checklists/`.

`.specify/memory/constitution.md` holds the project principles. J001 migrates into `specs/001-av-safety-case/`. The old `docs/i2p/j001-av-safety-case/spec.md` and `plan.md` become pointers. Every AC-n keeps its id, as a cross-reference on the FR or SC it became, so tests, the holdout and ADRs still resolve.

The factory stages wrap the spec-kit commands:
- 03 define: `/speckit-specify` and `/speckit-clarify`.
- 04 architect: `/speckit-plan`.
- 05 challenge: EGM plus `/speckit-checklist` and `/speckit-analyze`.
- 07 plan: `/speckit-tasks`. Each task group becomes a GitHub issue that keeps its "Why" section, and the issue links its T-ids.
- 08 build: builders (subagents or opencode) work one issue per worktree, red first. `/speckit-implement` is not run wholesale, because it would bypass review and the gates.
- Before every build wave, `/speckit-analyze` must report no CRITICAL findings.

Why: the operator chose spec-driven development with the full spec-kit CLI. Pinning the version and dry-running in a scratch clone keep it auditable.

Considered options: adopting the method by hand without the CLI (the research recommendation); a hybrid, using the CLI only for later features.

Status: accepted by the operator, 2026-12-08.
