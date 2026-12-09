# Research and decision log: AV safety case

One line per item. Sources are in `docs/i2p/j001-av-safety-case/research/`; decisions are in `docs/adr/`. Nothing is copied here.

## Research files
| File | Finding in one line |
|---|---|
| [01-gsn-cae-tools](../../docs/i2p/j001-av-safety-case/research/01-gsn-cae-tools.md) | GSN v3 is the notation; gsn2x (MIT) is the only live checker; other assurance tools are dormant or bound to Eclipse. |
| [02-ul4600-sotif-5083](../../docs/i2p/j001-av-safety-case/research/02-ul4600-sotif-5083.md) | UL 4600 text came from the Ed. 1 draft; ISO 21448 and ISO/TS 5083 are paywalled, so claims about them are secondary. |
| [03-published-av-safety-cases](../../docs/i2p/j001-av-safety-case/research/03-published-av-safety-cases.md) | Waymo's case splits into hazard branches; public cases show structure and metrics, not full evidence. |
| [04-confidence-quantification](../../docs/i2p/j001-av-safety-case/research/04-confidence-quantification.md) | Aggregated confidence numbers fail; use defeaters, Baconian m\|n and three-valued status (ADR 0004). |
| [05-human-benchmark-data](../../docs/i2p/j001-av-safety-case/research/05-human-benchmark-data.md) | Public human benchmarks exist (Scanlon 2024, Kusano 2025); comparison methods and caveats listed. |
| [06-per-city-counts](../../docs/i2p/j001-av-safety-case/research/06-per-city-counts.md) | All nine city x outcome cells exist in Kusano 2025 (counts Table 3, benchmarks Table 4). |
| [07-vru-shares-sgo](../../docs/i2p/j001-av-safety-case/research/07-vru-shares-sgo.md) | No public per-city human VRU share; use hub all-locations counts and a residual defeater. |
| [08-supabase-oauth-server](../../docs/i2p/j001-av-safety-case/research/08-supabase-oauth-server.md) | Supabase can act as OAuth 2.1 server via papyrus-home consent; ES256 signing keys and app registration are operator gates. |
| [09-gsn2x-format](../../docs/i2p/j001-av-safety-case/research/09-gsn2x-format.md) | gsn2x flattens unknown keys and has no defeater status, so defeaters go in their own file (ADR 0016). |
| [10-static-export-csp](../../docs/i2p/j001-av-safety-case/research/10-static-export-csp.md) | A Next static export needs hash-based CSP; nonces need a server (ADR 0018). |
| [11-pymc-determinism-mcse](../../docs/i2p/j001-av-safety-case/research/11-pymc-determinism-mcse.md) | Byte-identical reruns only on one host with `cores=1`; MCSE of a tail probability decides near-threshold claims. |
| [12-spec-kit](../../docs/i2p/j001-av-safety-case/research/12-spec-kit.md) | spec-kit v1.4.9 (MIT) fits; changes no settings, hooks or branches (ADR 0021). |
| [13-standards-clauses](../../docs/i2p/j001-av-safety-case/research/13-standards-clauses.md) | Clause map with levels per row, licensing rules, and a proposed trace map (ADR 0022). |

## Decision log (ADRs)
| ADR | Decision in one line |
|---|---|
| 0001 | Illustrative case on public data, not any company's case. |
| 0002 | Thin top, four branches, one developed to evidence. |
| 0003 | GSN v3 YAML (gsn2x style) with a CAE view; defeater encoding superseded by 0016. |
| 0004 | Defeater ledger and m\|n, no aggregated confidence number. |
| 0005 | Hierarchical Bayes; accept when P(RR < 1) clears the threshold at every spread. |
| 0006 | Typed, cited inputs; Waymo hub CSVs never committed; benchmark choice amended by the operator (see below). |
| 0007 | Guests read everything; the owner signs in with the Papyrus account. |
| 0008 | Python API on the box; guests read a static snapshot. |
| 0009 | Claim status: defeated > unsupported > supported; MCSE amendment. |
| 0010 | Stack mirrors road-digital-twin. |
| 0011 | Guests see a release tag plus a published run; the snapshot is the contract. |
| 0012 | One owner id; ES256 JWT verified against the Papyrus JWKS. |
| 0013 | Miles needed by a closed-form planning approximation. |
| 0014 | Runs by content hash (amended by 0015); `x-` prefix for our keys. |
| 0015 | Runs pinned to a git ref; publish reuses stored results; `run` and `assemble` split. |
| 0016 | Defeaters in `defeaters.yaml`; `case.yaml` stays plain gsn2x. |
| 0017 | Owner sign-in by Papyrus OAuth 2.1 code plus PKCE; token in memory. |
| 0018 | Hash-based CSP for the static export. |
| 0019 | UI direction C, outline-first. |
| 0020 | Component base and argument-tree rendering. |
| 0021 | Spec-driven development with spec-kit; `specs/001` is the source of truth. |
| 0022 | `x-std` clause traceability, titles only, with levels; Standards view; STPA plan. |
| 0023 | Kusano 2025 dynamic-adjusted benchmark is primary; supersedes the benchmark source in 0005 and 0006. |
| 0024 | Operational limits with reasons: parameter ranges, 60 s leeway, 10-min JWKS cache, 16 KB body, 120/300/600 s run budgets, 5-min publish bound (accepted). |

## Challenge round 1 (EGM, 2026-12-08)
T1 to T21 are in `docs/i2p/j001-av-safety-case/challenge.md`. Their results sit in ADR 0009, 0013, 0015 to 0018, `docs/model-spec.md` and the run split above.

## Contradictions found during the migration
Rule: the higher-numbered ADR wins; where no ADR decides, the later dated operator decision wins.
1. **Benchmark source.** ADR 0001, 0005 and 0006 name Scanlon et al. 2024 as the benchmark. `docs/model-spec.md`, `CONTEXT.md` and challenge T10 (operator, 2026-12-08) make Kusano et al. 2025 Table 4 (dynamic-adjusted) primary and Scanlon 2024 static the sensitivity input. Followed: the later operator decision. The ADRs 0005 and 0006 text needs an amendment (not edited here). Resolved by ADR 0023.
2. **Defeater encoding.** ADR 0003 says defeaters use the GSN v3 dialectic extension; ADR 0016 supersedes this. Followed 0016.
3. **Run id inputs.** ADR 0014 hashes parameters, inputs file bytes and git SHA; the old spec said the same; ADR 0015 hashes parameters plus commit SHA only (the SHA pins the inputs). Followed 0015 (FR-020).
4. **Journey priorities.** `docs/ui/01-discovery/flows.md` labels J-2 as P2 and J-3, J-4 as P1; this spec sets J-1, J-2 as P1 and J-3, J-4 as P2 (operator instruction for the migration). Followed the instruction; flows.md labels are now stale.
5. **`x-std` shape.** research/13 suggests `{id, edition, strength, basis}` and levels `P`, `TOC`, `SECONDARY`, `UNVERIFIED`; ADR 0022 uses `{standard, clause, title, relation, level}` with levels `P`, `OP`, `TOC`, `SECONDARY` and relations `addresses`, `partial`, `gap`. Followed 0022. UNVERIFIED rows are not shown.
6. **Copy rule versus standard names.** FR-013 (the former AC-13) allows only a few standard names as digits in copy; ADR 0022 lists more standards (ISO 26262, SAE J3016, IEEE 2846, ISO/PAS 8800). Resolved: the allowed list is unchanged; all other standard names and clause numbers come from the snapshot `standards` section.
7. **Navigation.** `docs/ui/02-ia/navigation.md` listed six top items and five phone items; adding Standards makes seven top items in R2 (limit 7) and puts Standards under More on phones.
