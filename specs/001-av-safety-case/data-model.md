# Data model: AV safety case

Files are in git unless noted. Our own fields use the `x-` prefix (ADR 0014). In documents, goal means claim and solution means evidence (CONTEXT.md).

## case.yaml (gsn2x-compatible)
GSN v3 elements: goal (claim), strategy, solution (evidence), context, assumption, justification. Links: `supportedBy`, `inContextOf`. `undeveloped: true` marks a deliberate gap. Our keys carry the `x-` prefix; structured values are allowed, gsn2x ignores them, and our check validates them (ADR 0016).

| Key | On | Meaning |
|---|---|---|
| `x-cae-block` | strategy | One of decomposition, substitution, concretion, calculation, evidence incorporation (FR-011) |
| `x-odd` | evidence | `{dimension: value}`; ODD cell the evidence names (city, road type, time of day, weather, speed band) |
| `x-rate-ratio` | claim | `{city, outcome}`; binds a leaf claim to its model cell (nine claims, FR-009) |
| `x-std` | claims, strategies and SPIs (others optional, FR-045) | List of standard references (ADR 0022); see below |
| `x-spi` | context | `lagging` or `leading`; SPIs are Context elements on the monitoring branch, which stays undeveloped (FR-010) |
| `x-note` | claim or context | Free note, for example "pending: road-digital-twin" on the leading SPI (FR-010) |

### x-std reference
```yaml
x-std:
  - standard: ul4600            # key into the standards catalogue
    clause: "16.2"              # clause number as printed (ranges "8.3-8.9", annexes "Annex J", whole standard "all")
    title: "Metric definition"  # official title, no clause text
    relation: partial           # addresses | partial | gap
    level: TOC                  # P | OP | TOC | SECONDARY
```
Rules: `standard` plus `clause` must resolve in `data/standards.yaml` (FR-046); `title` must equal the catalogue title; every reference has a `level`. Relations: `addresses` = the element's claim or evidence meets the clause's requirement as titled; `partial` = it meets some aspect; `gap` = it would address the clause if it were developed. The initial data follows research/13 section 8 (strength A, P, N map to `addresses`, `partial`, `gap`). A `gap` reference is written on the element that would address the clause if it were developed (for example an undeveloped branch).

## defeaters.yaml (ADR 0016)
```yaml
- id: D-vru-risk-transfer
  type: rebutting            # rebutting | undermining | undercutting
  target: <element id>       # must exist in case.yaml
  status: residual           # eliminated | open | residual
  reason: "..."              # non-empty (FR-021)
  evidence: [<evidence id>]  # optional
  x-std: [...]               # same shape as above
```
Named defeaters: D-benchmark-like-for-like, D-vru-risk-transfer, D-negligent-driving (FR-027).

## data/standards.yaml (catalogue, new, ADR 0022)
Keyed by `<standard>:<clause>`: `{standard_title, edition, clause, title, source_url, level, edition_note}`. `edition_note` carries the UL 4600 marker, exactly the string "Ed. 3 numbering to be confirmed" (FR-051) and is rendered from the snapshot. The catalogue lists the relevant clauses of each standard, not only the cited ones; a clause no element cites shows as a `gap` row. No clause text. A `licence_note` field credits openly licensed sources. Standards (eleven; FR-047): ul4600 (Ed. 3), iso21448 (2022), iso5083 (TS 2025), iso26262-2 (2018), iso34503 (2023), iso34502 (2022), sae-j3016 (J3016_202104), ieee2846 (2022), iso-pas-8800 (2024), gsn3 (SCSC-141C), uksosp (draft, June 2026).

## inputs.yaml (ADR 0006, 0023)
Each value is `{value, source: {cite, locator, url}}`.
- Per city: rider-only miles M (millions).
- Per city x outcome: fleet count k and benchmark rate b (crashes per million miles). Default benchmark: Kusano 2025 Table 4 dynamic-adjusted; Scanlon 2024 static for sensitivity.
- ODD dimension lists, each with a source.
- Default parameters (threshold, spread set, prior sd of mu, scale of tau, seed). The spread set lives in the parameters, not the inputs.
- SGO fixture reference: URL and download date.
- `data/sgo-fixture.csv`: committed subset of the NHTSA SGO ADS CSV. No Waymo hub CSV is ever committed (FR-019).

## Run parameters and results
Parameters: `{ref, threshold, spreads[], mu_sd, tau_scale, seed}`, copied into the snapshot as `meta.params` (FR-062). Allowed values (422 outside; ADR 0024): `ref` in {release, main}; `threshold` default 0.95 in [0.80, 0.999]; `spreads` default {0, 0.2, 0.4}, 1 to 5 unique finite values each in [0, 1.0], stored sorted ascending; `mu_sd` default 1 in [0.1, 5]; `tau_scale` default 0.5 in [0.05, 2]; `seed` an integer in [0, 2^31 - 1]; all numbers finite; no other fields.
Results file `data/runs/<run_id>.json` (baseline) or `results/<run_id>.json`: `run_id`, `ref`, `commit_sha`, `params`, per claim and spread `{median, ci95, p_lt1, p_gt1, mcse, ess_i, n_lt1}`, diagnostics (R-hat, ESS, divergences, retry flag). The results file holds the posterior summaries only; claim statuses, causes and miles needed are derived by `assemble`. Every output carries `run_id` (FR-012).

## SQLite (owner API and worker; additive migrations)
| Table | Columns |
|---|---|
| `runs` | `id` PK (run_id), `ref`, `commit_sha`, `params`, `results`, `statuses`, `state` (queued, running, done, failed), `error` (`interrupted`, `diagnostics`, `timeout`, or a message; `failed: diagnostics` after one retry, FR-059), `created_at`, `finished_at` |
| `jobs` | `id` PK (UUID), `kind` (run, publish, rollback; a `rollback` job is produced by the publish post-check, FR-057), `run_id`, `state` (queued, running, done, failed), `log_tail`, `created_at`, `finished_at` |
| `publications` (R2 only; R1 records `deploy/releases.log` and `/snapshot.sha256`) | `run_id`, `release_tag`, `published_at`, `snapshot_sha256` |

Each published snapshot is also kept as `snapshots/<run_id>.json`.

## Snapshot sections
One JSON document under `schema/snapshot.schema.json` (ADR 0011). Top-level sections: `meta`, `elements`, `claims`, `branches`, `ledger`, `coverage`, `odd`, `vru`, `standards`. Shapes in [contracts/snapshot.md](contracts/snapshot.md).

## Relationships
- A claim has zero or more `supportedBy` elements and `inContextOf` elements.
- A defeater targets one element; an element may be targeted by many.
- A rate-ratio claim binds to one model cell through `x-rate-ratio`; results are keyed by claim id and spread.
- `x-std` references point at catalogue entries; the Standards view groups them by standard and clause.
- A run belongs to one ref; a publication points at one run on the latest release tag.
