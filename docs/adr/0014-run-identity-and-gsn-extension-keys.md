# Runs are identified by content hash; our fields in the GSN YAML use an `x-` prefix

A run's id is the first 12 hex digits of sha256 over its canonical JSON parameters, the inputs file bytes and the git SHA. Asking for an identical run returns the existing run instead of creating a new one, which works because the model is deterministic on one host (AC-16). In `case.yaml`, every field that gsn2x does not define (defeaters, CAE block, rate-ratio bindings) is written under an `x-` prefix, so gsn2x can still check the file.

Why: content-addressed runs make "same inputs, same answer" checkable, and duplicate runs impossible. The prefix keeps the file valid for the standard tool (ADR 0003) without a second, stripped copy. Whether gsn2x ignores `x-` keys is tested first in the case-model ticket. If it does not, the fallback is to export a stripped copy for gsn2x only.

Amended by ADR 0015 (run-id inputs).
