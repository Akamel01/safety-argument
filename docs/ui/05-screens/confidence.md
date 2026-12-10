# Screen: confidence

Route: `/confidence` (from routes.csv) · Roles: guest, user, owner · UI scale: M · Release R1

## Purpose
Show how confident the case is as counts and a list of doubts, never a score.

## Journey steps
| Journey | Step | What the user does here | Success signal |
|---|---|---|---|
| J-3 | J-3.2 | Opens Confidence | Page shows ledger |
| J-3 | J-3.3 | Reads m|n per branch and the defeater ledger | MnCount per branch, ledger rows |
| J-3 | J-3.4 | Finds miles needed and residual doubts | Per unsupported claim: miles or reason; residual list per branch |

## Layout
- 375: Branch MnCounts as stacked cards, residual doubts, miles needed, Coverage, ledger last in a scroll region.
- 320: Uses the 375 layout with no horizontal page scroll; wide tables become stacked rows; the GSN outline indents at most 3 levels, then wraps.
- 768: Two-column cards.
- 1280: Left rail with branch jump list, content right; ledger full width.

## Content and copy
microcopy.csv keys: confidence.title, confidence.mn, confidence.mn.none, confidence.ledger.*, confidence.residual.*, confidence.coverage.title, confidence.error.network, claim.milesneeded.*. No lorem; numbers come from the snapshot or API only (AC-13).

## Components
| Component (from components.md) | Variant | States used |
|---|---|---|
| MnCount | per branch | default |
| DefeaterLedger | full | default, loading, error, empty |
| DefeaterStatusChip | three | default |
| CoverageMatrix | argument, ODD, defeater | default, empty |
| Notice, EmptyState, ErrorState | per state | default |

## Data contract
| Field | Source (endpoint or store) | Type | Empty | Loading | Error |
|---|---|---|---|---|---|
| branches[*].m, n, residual ids, defeater coverage | snapshot.branches | ints, ids, ratio or n/a | confidence.mn.none | n/a | confidence.error.network |
| ledger[*] | snapshot.ledger | id, type, target, status, reason | confidence.ledger.empty | n/a | same |
| coverage.argument, odd | snapshot.coverage, snapshot.odd | ratio, matrix | partial notice | n/a | n/a |
| miles needed per unsupported claim | snapshot.claims | number or enum | omitted | n/a | n/a |

## States
Each row of this screen in `matrix.csv`; id is `<screen>.<state>`.
- `confidence.ideal` (mark: none): m|n per branch (MnCount), DefeaterLedger, residual doubts list per branch, Coverage section (argument, ODD, defeater) and miles needed per unsupported claim (or why not attainable).
- `confidence.empty` (mark: none): Branch with no identified defeaters (confidence.mn.none), ledger empty with no run (confidence.ledger.empty), no residual doubts (confidence.residual.none).
- `confidence.loading` (mark: loading): Route transition pending more than 300 ms: LivingMarkStatus loading with 'Loading the safety case.' (common.loading) under the nav. Page content is prerendered from the snapshot at build, so there is no data fetch (inferred).
- `confidence.error-network` (mark: none): Ledger could not load (confidence.error.network) with Reload.
- `confidence.signed-out` (mark: none): Guest sees the normal render: no sign-in prompt, no cookie, no API request (AC-34). R2 nav shows 'Owner sign-in'.
- `confidence.partial` (mark: none): Ledger present but coverage or miles needed missing from the snapshot: those sections show a Notice 'Not available in this run'; ledger and m|n stay.
- `confidence.error-validation` (mark: none): Ledger filters are native selects with fixed options; an unknown ?branch= or ?status= is ignored and the full ledger shows.
- `confidence.permission-denied` (mark: none): N/A: every role (guest, signed-in non-owner, owner) may read public pages.
- `confidence.offline` (mark: waiting): Loaded page stays readable (snapshot is baked in). OfflineBanner with waiting mark; links to routes not yet fetched fall into error-network. No service worker in R1 (inferred).
- `confidence.extreme-content` (mark: none): Ledger of 40 defeaters: table scrolls inside its region at 375, reasons wrap, first 20 rows shown with 'Show all'; ODD matrix scrolls in its own region.

## Interactions
| Trigger | Response | Feedback (<=100 ms) | Error path |
|---|---|---|---|
| Filter ledger by branch or status | Rows filter in place, count announced | Immediate | unknown value ignored |
| Follow a defeater target link | Navigate to the claim | Pressed state | error-network |

## Accessibility
H1 Confidence; H2 per section. MnCount accessible name is the long form. Filter result count in a polite live region. Ledger is a table with headers; scroll region labelled and focusable.

## Reference screens
claim (tables), home (cards)
