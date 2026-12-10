# Defeaters live in their own ledger file; case.yaml stays plain gsn2x

`case.yaml` holds only gsn2x elements, with scalar `x-` fields (CAE block, ODD tags, rate-ratio bindings). The defeater ledger lives in `defeaters.yaml`. Each entry has an id, a type (rebutting, undermining or undercutting), a target element id, a status (eliminated, open or residual), a reason, and optional evidence ids. The build checks that every target exists. This supersedes the part of ADR 0003 that encoded defeaters with the GSN v3 dialectic extension.

Why: gsn2x models dialectic as counter-goal and counter-solution elements (`CG`, `CSn`) with `challenges` and `defeated`, which are boolean and visual (research/09). It cannot carry an open, residual or eliminated status, or the reason for one. Unknown element keys are flattened to strings and read errors are silently swallowed (gsn2x `src/gsn.rs` `deser_additional`, checked at source), so nesting a ledger inside elements would go unchecked. A separate file keeps `case.yaml` valid for the standard tool and gives the ledger a schema of its own.

Considered options: `CG`/`CSn` elements (no status or reason); nested `x-defeaters` (silently stringified, unchecked by gsn2x).

Status: accepted by the operator, 2026-12-08.

Supersedes: the dialectic encoding in ADR 0003.

Amendment: structured values in `x-` keys are allowed. gsn2x ignores them, and `safetycase check` validates them.
