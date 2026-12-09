# Screen: home

Route: `/` (from routes.csv) · Roles: guest, user, owner · UI scale: M · Release R1

## Purpose
Give a recruiter the headline in one phone screen and give an interviewer the shape of the argument, gaps included.

## Journey steps
| Journey | Step | What the user does here | Success signal |
|---|---|---|---|
| J-1 | J-1.1 | Opens the site | Outline visible |
| J-2 | J-2.1 | Opens home at 375 | First screen renders |
| J-2 | J-2.2 | Reads the first screen | Sees what it is, top claim status, results line, disclaimer, no scrolling |
| J-3 | J-3.1 | Starts the confidence journey | Nav to Confidence is one tap |

## Layout
- 375: Header with Crown, then title (40 to 28 px), what-it-is line, top-claim and results Cards, disclaimer, Open the argument (48 px high), published run id. Outline below the fold. BottomNav fixed.
- 320: Uses the 375 layout with no horizontal page scroll; wide tables become stacked rows; the GSN outline indents at most 3 levels, then wraps.
- 768: Same order, wider measure, TopNav pill replaces BottomNav.
- 1280: Two columns, lead 5/12 sticky left, outline 7/12 right (direction C). Max width 1280.

## Content and copy
microcopy.csv keys: home.title, home.what, home.topclaim, home.results, home.cta, home.runid, home.empty, common.disclaimer, common.status.*. No lorem; numbers come from the snapshot or API only (AC-13).

## Components
| Component (from components.md) | Variant | States used |
|---|---|---|
| AppShell, TopNav, BottomNav | default | selected |
| Card | results | default |
| ArgumentTree, ArgumentNode | outline | default, hover, focus-visible, selected |
| DataRow | 3 x 3 outcome rows | default, error (partial) |
| ClaimStatusBadge | all five | default |
| Button | primary | default, hover, focus-visible, active |

## Data contract
| Field | Source (endpoint or store) | Type | Empty | Loading | Error |
|---|---|---|---|---|---|
| meta.run_id | snapshot.meta | string | Hidden, home.empty | n/a (prerendered) | n/a |
| claims[*].status, counts | snapshot.claims | enum x9 | Shown as no run | n/a | partial row |
| branches (4), undeveloped count | snapshot.branches | object | Structure only | n/a | n/a |
| elements (outline) | snapshot.elements | tree | Never empty | n/a | build fails |
| DataRow: events, miles, observed, benchmark | snapshot.claims[*].leaf | numbers with run_id or source | 'Not available in this run' | n/a | n/a |

## States
Each row of this screen in `matrix.csv`; id is `<screen>.<state>`.
- `home.ideal` (mark: none): First viewport at 375 and 1280 (AC-28): title, what-it-is line, top claim framed as deliberate (home.topclaim), results line (home.results), the disclaimer, and Open the argument. Outline of top claim, strategy and four branches follows; developed branch expands to 3 x 3 DataRows.
- `home.empty` (mark: none): No published run (home.empty): outline renders structure with every status shown as Undeveloped or 'no run', no numbers; Open the argument remains.
- `home.loading` (mark: loading): Route transition pending more than 300 ms: LivingMarkStatus loading with 'Loading the safety case.' (common.loading) under the nav. Page content is prerendered from the snapshot at build, so there is no data fetch (inferred).
- `home.error-network` (mark: none): Client navigation could not fetch this route: ErrorState network, copy common.error.network, Reload button. Nav stays usable.
- `home.signed-out` (mark: none): Guest sees the normal render: no sign-in prompt, no cookie, no API request (AC-34). R2 nav shows 'Owner sign-in'.
- `home.partial` (mark: none): Run published but one claim lacks results: that DataRow shows 'Not available in this run' with the evidence link; other rows normal; results line counts only claims with a status.
- `home.error-validation` (mark: none): N/A: no input fields on this screen.
- `home.permission-denied` (mark: none): N/A: every role (guest, signed-in non-owner, owner) may read public pages.
- `home.offline` (mark: waiting): Loaded page stays readable (snapshot is baked in). OfflineBanner with waiting mark; links to routes not yet fetched fall into error-network. No service worker in R1 (inferred).
- `home.extreme-content` (mark: none): City names, long branch titles and a 9-digit mile count wrap; ids never truncate; at 320 the DataRow stacks and nothing scrolls horizontally.

## Interactions
| Trigger | Response | Feedback (<=100 ms) | Error path |
|---|---|---|---|
| Tap Open the argument | Navigate to /argument | Pressed state at once | error-network |
| Toggle a branch | Expand or collapse | Chevron turn 200 ms | n/a |
| Select a claim link | Navigate to the claim | Pressed state | error-network |

## Accessibility
Landmarks: banner, nav (labelled), main, contentinfo. One H1 (title); H2 per section; outline is a nested list under an H2 'Argument outline'. Focus order: skip link, nav, Open the argument, outline in document order. Disclosure toggles are buttons with aria-expanded. Results line is plain text, not live.

## Reference screens
docs/ui/03-direction/C-outline-first/index.html (render); B-ledger render for DataRow
