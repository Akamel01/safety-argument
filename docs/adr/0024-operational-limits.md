# Operational limits: parameter ranges, token leeway, caches, size limits, run-time budgets and the publish bound

These numbers appear in the spec, the API contract and the tests. This ADR records each with its reason so none is untraced.

- **Parameter ranges (FR-037).** Threshold [0.80, 0.999]: below 0.80 the criterion is too weak to mean "acceptably low", and above 0.999 the Monte Carlo error of 10,000 draws can never clear it. Spreads in [0, 1.0], 1 to 5 values: 1.0 doubles the benchmark rate, the widest uncertainty worth showing, and five values bound the run time (see below). Prior sd of mu in [0.1, 5]: from tight to nearly flat on the log scale. Tau half-normal scale in [0.05, 2]: from near-pooled to weakly informative. Seed in [0, 2^31 - 1]: fits a signed 32-bit integer on every host.
- **Clock leeway, 60 s (FR-035).** Absorbs normal clock drift between the box and the Papyrus token issuer without making an expired token usable for long.
- **JWKS cache, 10 minutes (FR-055).** Avoids a fetch per request and lets key rotation take effect within one cache lifetime.
- **Request body limit, 16 KB (FR-060).** The largest valid body is five numbers, a ref and up to five spreads, well under 1 KB; 16 KB leaves room and stops abuse.
- **Run-time budgets, 120 s, 300 s and 600 s (SC-011).** With default parameters (3 spreads) a run must finish in 120 s on the box; with 5 spreads (the maximum) in 300 s, because the cost grows with the spread count; the worker kills a run at 600 s so a hung sampler cannot hold the single run slot or starve the Librarian on the shared box. This replaces the earlier 180 s kill.
- **Publish bound, 5 minutes (FR-040).** From creating the publish job to a signed-out fetch returning the new hash: a build, a deploy and a CDN propagation fit well inside it.

- **Paraphrase limit, 15 words (FR-050).** A short paraphrase of a paywalled clause is the most that is safe to show; 15 words conveys the gist of a clause title and rules out reproducing clause text.
- **SC-009 pass rule, at least 4 of 5 on every probe.** The holdout judge scores each probe out of 5; requiring 4 on every probe makes the pass objective and stops one strong answer hiding a weak one.

Status: accepted by the orchestrator, 2026-12-09. These are engineering limits, not stats-model parameters; the operator may change any number, and the spec, contract and tests follow.
