# A run is pinned to one git ref; publishing reuses its stored results

Every run executes against one git ref: the latest release tag, or main for a draft. The ref is exported to a fresh directory, never built from a working tree. `run_id` hashes the canonical parameters (seed included) together with the ref's commit SHA, so one id fixes the code, case, inputs and parameters at once. Only a run on the latest release tag can be published. Publishing assembles the snapshot from that run's stored results without re-running the model. Building is split in two: `run` samples the model (slow, box only) and `assemble` builds the snapshot (fast, anywhere). A committed baseline results file lets the Mac, CI and the web build work without sampling.

Why: the EGM challenge found that, without this, a run computed on main could be shown next to a different release, so guests would see results that do not belong to the argument they are reading. Splitting the commands keeps model work on the box and keeps the fast gate fast.

Considered options: publishing re-runs the model on the tag (slower, and it would duplicate a run the owner has already checked); runs always on main (breaks the separation between release and draft in ADR 0011).

Status: accepted by the operator, 2026-12-08.

Amends: ADR 0014's run-id inputs (the commit SHA, not the input bytes).

Note: publishing never re-runs a run. The R1 release script creates the run once at the tag commit and then publishes it (FR-063).
