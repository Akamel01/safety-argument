# Comprehension Review: Stage 6, j001 AV safety case

Reviewer: egm-comprehension (fresh context). It read spec.md (the FeatureRange) and plan.md (the DetailedRange) and nothing else. Report transcribed by the orchestrator; findings kept verbatim in substance.

**Verdict:** no blockers, 12 major, 12 nit.

## Major
1. **Run, build and publish do not connect.** Neither document says how stored run results reach the build, whether publishing re-runs the model, or which checkout (main or the release tag) an API run uses for the case, the inputs and the git SHA. As a result, a run made on main could be published against a release it does not match.
2. **The top claim is always `unsupported`.** The rules make it so: the undeveloped branches and the leading SPI cap it. Neither document says this is intended, or how the first screen frames it (AC-28, J-2).
3. **Defeater terms are undefined.** `residual` has no definition in the documents, and "closed" (AC-44) is not one of the statuses.
4. **Statistical terms are undefined in the documents.** μ, τ, spread and RR are not defined, and the documents do not link to ADR 0005 or 0013 directly.
5. **The performance budget contradicts itself.** The plan's non-functional budgets say p75 LCP and INP, while the spec and the AC homes table say lab LCP, TBT and CLS.
6. **The "read-only clone" is written to.** The jobs run `git fetch` in it and check out a tag, so it is not read-only. The plan must say how a tag is materialised.
7. **Publish jobs cannot be tracked.** There is no status endpoint, no jobs table, and "history" is undefined.
8. **The `x-` key rule conflicts with the data model.** `cae_block`, `defeaters` and `undeveloped` appear without the prefix. Defeaters are shown both nested and with a `target` field. The mapping from goal and solution to claim and evidence is not stated.
9. **"The box" and "Librarian" are undefined.**
10. **"Papyrus" and "papyrus-home" are undefined,** including what the stand-in is and how OAuth client registration works.
11. **The Waymo hub CSV ban is unexplained.** The documents give no reason for the ban and do not say where the fleet figures come from.
12. **The ODD coverage mechanism is unclear.** They do not say how evidence "names" a cell, or whether the grid is a cross-product or one list per dimension.

## Nits
1. Process jargon (stage numbers and gate ids) is undefined.
2. "Operator" and "owner" are both used for the same person.
3. The symbol m means both eliminated defeaters and miles; k and m are undefined in AC-18.
4. Acronyms are not expanded: VRU, SPI, SGO, rider-only miles, Assurance 2.0, RAND, Koopman & Widen.
5. m|n is used before it is defined.
6. ODD coverage comes from the inputs, so does it need a source (AC-12)?
7. The spread set appears both in the inputs and as a parameter. Which one wins, and which one is hashed?
8. The plan narrows AC-16 to "same host" but the spec does not.
9. The threat-model JWT row understates AC-36.
10. The authorization matrix says "any /v1/*" but healthz is public.
11. Miles are given per city and outcome; they should be per city.
12. Loose ends: the tracker parent; the repo is public; the evidence behind the lagging SPI; where the walkthrough render code lives.
