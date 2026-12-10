# Screen: argument-gsn

Route: `/argument` (from routes.csv) · Roles: guest, user, owner · UI scale: M · Release R1

## Purpose
Show the whole argument as a GSN outline so a reader can see where it is developed and where it is deliberately not.

## Journey steps
| Journey | Step | What the user does here | Success signal |
|---|---|---|---|
| J-1 | J-1.2 | Arrives from nav | Tree shown |
| J-1 | J-1.3 | Opens the developed branch, notes undeveloped ones | Branch expanded, undeveloped marked with word and icon |
| J-4 | J-4.1 | Opens the Argument page | Tree and ViewSwitch present |

## Layout
- 375: Title, ViewSwitch, legend, tree full width; DetailPanel appears below the tree after a selection, with a jump link.
- 320: Uses the 375 layout with no horizontal page scroll; wide tables become stacked rows; the GSN outline indents at most 3 levels, then wraps.
- 768: Same, tree indent 22 px per level.
- 1280: Two columns: tree 7/12, sticky DetailPanel 5/12.

## Content and copy
microcopy.csv keys: argument.title, argument.switch.gsn, argument.switch.cae, argument.legend.undeveloped, argument.empty.selection. No lorem; numbers come from the snapshot or API only (AC-13).

## Components
| Component (from components.md) | Variant | States used |
|---|---|---|
| ViewSwitch | GSN selected | all |
| ArgumentTree, ArgumentNode, DisclosureToggle | GSN labels | all but disabled, loading, error |
| ClaimStatusBadge | five | default |
| DetailPanel | summary | default, loading |
| EmptyState | no selection | default |

## Data contract
| Field | Source (endpoint or store) | Type | Empty | Loading | Error |
|---|---|---|---|---|---|
| elements | snapshot.elements | tree with types | Never empty | n/a | build fails |
| claims[*].status | snapshot.claims | enum | no-run note | n/a | n/a |
| branches[*] | snapshot.branches | m, n | n/a | n/a | n/a |

## States
Each row of this screen in `matrix.csv`; id is `<screen>.<state>`.
- `argument-gsn.ideal` (mark: none): Full GSN outline with ViewSwitch, legend (argument.legend.undeveloped), context lists, status on every claim; selecting a claim opens DetailPanel summary beside (1280) or below (375) with link to the claim page.
- `argument-gsn.empty` (mark: none): No claim selected (argument.empty.selection): DetailPanel shows the prompt; tree fully usable.
- `argument-gsn.loading` (mark: loading): Route transition pending more than 300 ms: LivingMarkStatus loading with 'Loading the safety case.' (common.loading) under the nav. Page content is prerendered from the snapshot at build, so there is no data fetch (inferred).
- `argument-gsn.error-network` (mark: none): Client navigation could not fetch this route: ErrorState network, copy common.error.network, Reload button. Nav stays usable.
- `argument-gsn.signed-out` (mark: none): Guest sees the normal render: no sign-in prompt, no cookie, no API request (AC-34). R2 nav shows 'Owner sign-in'.
- `argument-gsn.partial` (mark: none): Snapshot has no run: tree shows structure, claim statuses read Undeveloped or Unsupported by rule with 'no run' note; no results in panel.
- `argument-gsn.error-validation` (mark: none): Unknown or malformed ?claim= in the URL is ignored: tree opens with no selection (argument.empty.selection); no error shown.
- `argument-gsn.permission-denied` (mark: none): N/A: every role (guest, signed-in non-owner, owner) may read public pages.
- `argument-gsn.offline` (mark: waiting): Loaded page stays readable (snapshot is baked in). OfflineBanner with waiting mark; links to routes not yet fetched fall into error-network. No service worker in R1 (inferred).
- `argument-gsn.extreme-content` (mark: none): Deep nesting: indent caps at 5 levels (later levels keep the connector but stop indenting) so 375 stays readable; 300-character claim text clamps at 6 lines with Show more.

## Interactions
| Trigger | Response | Feedback (<=100 ms) | Error path |
|---|---|---|---|
| Select a claim node | DetailPanel fills; URL gets ?claim= | Selected style at once | unknown claim ignored |
| Switch to CAE | Navigate to /argument/cae keeping ?claim= | Selected view style | error-network |
| Toggle branch | Expand or collapse | 200 ms chevron | n/a |

## Accessibility
H1 Argument. Tree is nested lists, not role=tree (ADR 0020); Tab reaches each claim link and each toggle (AC-35). Selecting a claim moves focus to the DetailPanel heading; closing returns focus to the node. Legend is text. Status never by colour alone.

## Reference screens
home (outline), docs/ui/03-direction/C-outline-first/index.html
