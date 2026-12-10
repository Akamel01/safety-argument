# Screen: claim

Route: `/claims/[claim_id]` (from routes.csv) · Roles: guest, user, owner · UI scale: M · Release R1

## Purpose
Let an interviewer probe one claim: criterion, evidence, results per spread, defeaters and miles needed.

## Journey steps
| Journey | Step | What the user does here | Success signal |
|---|---|---|---|
| J-1 | J-1.4 | Selects a city and outcome claim | Claim page opens |
| J-1 | J-1.5 | Reads criterion, evidence, results | All sections present (AC-29, AC-30) |
| J-1 | J-1.6 | Reads defeaters, follows link to residual doubts | Link to Confidence branch reachable |

## Layout
- 375: Claim text and badge, then sections in order, DetailPanel full width; ResultsTable scrolls in its region; outline link at top.
- 320: Uses the 375 layout with no horizontal page scroll; wide tables become stacked rows; the GSN outline indents at most 3 levels, then wraps.
- 768: Same, wider tables.
- 1280: Two columns: content 8/12, sticky branch outline 4/12.

## Content and copy
microcopy.csv keys: claim.title, claim.section.*, claim.milesneeded.*, claim.empty.*, claim.undeveloped, claim.partial, claim.error.notfound, claim.source.link. No lorem; numbers come from the snapshot or API only (AC-13).

## Components
| Component (from components.md) | Variant | States used |
|---|---|---|
| DetailPanel | full | default, loading |
| ClaimStatusBadge | five incl. too-close-to-call | default |
| ResultsTable | per spread | default, error |
| SourceLink | evidence | all link states |
| DefeaterStatusChip | three | default |
| EmptyState, Notice, ErrorState | per state | default |

## Data contract
| Field | Source (endpoint or store) | Type | Empty | Loading | Error |
|---|---|---|---|---|---|
| claims[claim_id].status, text | snapshot.claims | enum, string | claim.undeveloped | n/a | claim.error.notfound |
| claims[claim_id].results[spread]: median, interval, P(RR<1) | snapshot.claims | numbers with run_id | claim.partial | n/a | n/a |
| miles needed, or reason not attainable | snapshot.claims | number or enum | omitted | n/a | n/a |
| evidence, context, assumptions | snapshot.elements | list | claim.empty.evidence | n/a | n/a |
| defeaters targeting the claim | snapshot.ledger | list | claim.empty.defeaters | n/a | n/a |
| sources | snapshot.meta.sources | citation, URL | hidden | n/a | n/a |

## States
Each row of this screen in `matrix.csv`; id is `<screen>.<state>`.
- `claim.ideal` (mark: none): Claim text and ClaimStatusBadge, acceptance criterion, evidence with SourceLinks, ResultsTable per spread, defeaters, miles needed, context items; breadcrumb back to the branch in the outline.
- `claim.empty` (mark: none): Claim with no evidence or no defeaters or undeveloped: claim.empty.evidence, claim.empty.defeaters ('a count of zero, not a finding of safety'), claim.undeveloped; each section replaced by its EmptyState.
- `claim.loading` (mark: reading): Selecting another claim in the side outline swaps the panel: LivingMarkStatus reading for the section while it renders; route transitions use loading (common.loading).
- `claim.error-network` (mark: none): Client navigation could not fetch this route: ErrorState network, copy common.error.network, Reload button. Nav stays usable.
- `claim.signed-out` (mark: none): Guest sees the normal render: no sign-in prompt, no cookie, no API request (AC-34). R2 nav shows 'Owner sign-in'.
- `claim.partial` (mark: none): Results missing in the published run (claim.partial): evidence and defeaters shown, results section replaced by the notice with link to Confidence.
- `claim.error-validation` (mark: none): Unknown claim_id in the URL (claim.error.notfound): ErrorState notfound with Open the argument. Treated as validation of the route parameter.
- `claim.permission-denied` (mark: none): N/A: every role (guest, signed-in non-owner, owner) may read public pages.
- `claim.offline` (mark: waiting): Loaded page stays readable (snapshot is baked in). OfflineBanner with waiting mark; links to routes not yet fetched fall into error-network. No service worker in R1 (inferred).
- `claim.extreme-content` (mark: none): Eight defeaters, six evidence links with long titles and three spreads: ResultsTable scrolls in its own region at 375; titles wrap; miles needed with 9 digits wraps.

## Interactions
| Trigger | Response | Feedback (<=100 ms) | Error path |
|---|---|---|---|
| Open source link | New tab to primary URL | Link pressed state | browser error, not ours |
| Open branch residual doubts | Navigate to /confidence#branch | Pressed state | error-network |
| Previous or next claim in branch | Navigate | Pressed state | error-network |

## Accessibility
H1 is 'Claim <id>' plus text. Section headings H2 in the order of the panel. Results table has a caption, scope headers, and a labelled focusable scroll region. External links announce they open a new tab. Status badge words, not icons alone.

## Reference screens
argument-gsn, home DataRow
