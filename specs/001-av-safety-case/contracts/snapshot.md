# Contract: snapshot

One JSON document, validated by `schema/snapshot.schema.json` (own ticket; reviewed before any viewer ticket). It is the only interface between the tooling, the API and the web viewer (ADR 0011). Built by `safetycase assemble` from the release tag plus a run. The guest site reads only this file (FR-034).

## Top-level sections
| Section | Content | Spec |
|---|---|---|
| `meta` | `run_id`, `release` tag, `commit_sha`, `built_at`, `sources[]` (cite, locator, url, secondary flag), schema version, `params` (`ref`, `threshold`, `spreads`, `mu_sd`, `tau_scale`, `seed`); the acceptance criterion text renders from `params`, never from case text | FR-012, FR-031, FR-062 |
| `elements` | Every case element: id, type, text, links, `undeveloped`, `x-` fields, CAE block type on strategies | FR-007 to FR-011 |
| `claims` | Per claim: status, causes, context ids, evidence ids; rate-ratio leaves add counts, miles, benchmark with source, per spread median, interval, P(RR < 1), P(RR > 1), MCSE, the spread's status (supported, unsupported, defeated or too close to call) and, per claim, miles needed or reason. No probability, score or confidence on a non-leaf claim | FR-014 to FR-017, FR-023 |
| `branches` | Keyed by branch claim id: `m`, `n`, open and residual defeater ids, defeater coverage or `n/a`, warning "no defeaters identified" when n = 0 | FR-022, FR-026 |
| `ledger` | Every defeater: id, type, target, status, reason, evidence ids | FR-021 |
| `coverage` | `argument`: leaf claims with evidence / all leaves | FR-024 |
| `odd` | Matrix over city, road type, time of day, weather, speed band; each cell `covered` or `gap` | FR-025 |
| `vru` | Per city: fleet VRU-involved crash share from the SGO fixture; all-locations hub counts per group (pedestrian, cyclist, motorcycle; human benchmark versus fleet) as the hub shows them, plus their total whose source locator states the sum; each value with its source | FR-018, FR-062 |
| `standards` | See below | FR-045 to FR-053 |

## `standards` section
```json
{
  "catalogue": { "ul4600:16.2": {"standard": "ul4600", "standard_title": "...", "edition": "...", "clause": "16.2",
                  "title": "...", "source_url": "...", "level": "TOC", "edition_note": "..."} },
  "refs":      [ {"element": "<id>", "key": "ul4600:16.2", "relation": "partial", "level": "TOC"} ],
  "matrices":  { "ul4600": { "rows": [ {"clause": "16.2", "title": "...", "level": "TOC",
                   "addresses": ["<id>"], "partial": ["<id>"], "gap": ["<id>"], "source": null } ] } },
  "notice":    "illustrative trace, not a conformance assessment"
}
```
Rules: matrices are computed from `refs`, never hand-written; every row has `level`; a `SECONDARY` row has a non-null `source`; the section holds clause numbers and titles only, no clause text; the strings "conforms to" and "compliant with" never appear.

## Invariants (schema or build checks)
- Every number carries a `source` or a `run_id`, except structural counts.
- Every strategy has a CAE block type.
- No probability, score or confidence field on a non-leaf claim.
- Every `x-std` key resolves in `standards.catalogue`.
- Hash of the file is recorded at publish and checked after deploy.
