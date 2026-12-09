# Screen: sources

Route: `/sources` (from routes.csv) · Roles: guest, user, owner · UI scale: M · Release R1

## Purpose
List every source with its locator and primary URL so any number can be traced.

## Journey steps
| Journey | Step | What the user does here | Success signal |
|---|---|---|---|
| J-1 | J-1.A2 | Opens Sources to check a primary URL | Each source has a working link (AC-31) |

## Layout
- 375: Stacked list; each source a Card-less row with citation, locator, link.
- 320: Uses the 375 layout with no horizontal page scroll; wide tables become stacked rows; the GSN outline indents at most 3 levels, then wraps.
- 768: Same.
- 1280: Table: citation, locator, used by, link; max width 1280.

## Content and copy
microcopy.csv keys: sources.title, sources.note.secondary, sources.empty, sources.error.network. No lorem; numbers come from the snapshot or API only (AC-13).

## Components
| Component (from components.md) | Variant | States used |
|---|---|---|
| Table | sources | default, empty, error |
| SourceLink | each row | all link states |
| Notice | secondary note | default |

## Data contract
| Field | Source (endpoint or store) | Type | Empty | Loading | Error |
|---|---|---|---|---|---|
| sources[*]: cite, locator, url, secondary flag | snapshot.meta.sources | strings, bool | sources.empty | n/a | sources.error.network |
| used-by claim ids | snapshot.claims | ids | hidden | n/a | n/a |

## States
Each row of this screen in `matrix.csv`; id is `<screen>.<state>`.
- `sources.ideal` (mark: none): Every source: citation, locator, URL as SourceLink, 'secondary' tag with sources.note.secondary for paywalled standards.
- `sources.empty` (mark: none): Inputs file did not load (sources.empty) with Reload.
- `sources.loading` (mark: loading): Route transition pending more than 300 ms: LivingMarkStatus loading with 'Loading the safety case.' (common.loading) under the nav. Page content is prerendered from the snapshot at build, so there is no data fetch (inferred).
- `sources.error-network` (mark: none): Source list could not load (sources.error.network) with Reload.
- `sources.signed-out` (mark: none): Guest sees the normal render: no sign-in prompt, no cookie, no API request (AC-34). R2 nav shows 'Owner sign-in'.
- `sources.partial` (mark: none): A source lacks a locator: row shows citation and URL, locator cell 'Not given' (the build rejects a missing URL, AC-12).
- `sources.error-validation` (mark: none): N/A: no input fields on this screen.
- `sources.permission-denied` (mark: none): N/A: every role (guest, signed-in non-owner, owner) may read public pages.
- `sources.offline` (mark: waiting): Loaded page stays readable (snapshot is baked in). OfflineBanner with waiting mark; links to routes not yet fetched fall into error-network. No service worker in R1 (inferred).
- `sources.extreme-content` (mark: none): 40-character-plus titles and 200-character URLs wrap with break-all on the URL; no horizontal scroll.

## Interactions
| Trigger | Response | Feedback (<=100 ms) | Error path |
|---|---|---|---|
| Open a source | New tab | Pressed state | browser error |
| Follow used-by link | Navigate to claim | Pressed state | error-network |

## Accessibility
H1 Sources. At 375 the table becomes a list of definition groups, not a scrolled table. Secondary tag is text. External link icon has hidden text.

## Reference screens
methodology, confidence
