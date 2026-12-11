# Screen: argument-cae

Route: `/argument/cae` (from routes.csv) · Roles: guest, user, owner · UI scale: M · Release R1

## Purpose
Show the same argument in CAE notation so a reader who thinks in claims, arguments and evidence can check it.

## Journey steps
| Journey | Step | What the user does here | Success signal |
|---|---|---|---|
| J-4 | J-4.2 | Switches to the CAE view | Same claim ids, block type on each strategy, selection kept |

## Layout
- 375: Same as argument-gsn; block-type tag under each strategy text.
- 320: Uses the 375 layout with no horizontal page scroll; wide tables become stacked rows; the GSN outline indents at most 3 levels, then wraps.
- 768: As argument-gsn.
- 1280: As argument-gsn.

## Content and copy
microcopy.csv keys: argument.title, argument.switch.cae, argument.cae.blocktype, argument.cae.unset, argument.empty.selection, argument.legend.undeveloped. No lorem; numbers come from the snapshot or API only (AC-13).

## Components
| Component (from components.md) | Variant | States used |
|---|---|---|
| ViewSwitch | CAE selected | all |
| ArgumentTree, ArgumentNode | CAE labels (Claim, Argument, Evidence) with block type | all but disabled, loading, error |
| ClaimStatusBadge | five | default |
| DetailPanel | summary | default |

## Data contract
| Field | Source (endpoint or store) | Type | Empty | Loading | Error |
|---|---|---|---|---|---|
| elements[*].x-cae-block | snapshot.elements | enum of 5 block types | Never empty | n/a | build fails |

## States
Each row of this screen in `matrix.csv`; id is `<screen>.<state>`.
- `argument-cae.ideal` (mark: none): Same claim ids as GSN view (AC-33), each strategy with its block type (argument.cae.blocktype), selected claim stays selected and scrolled into view.
- `argument-cae.empty` (mark: none): No claim selected: same prompt as GSN (argument.empty.selection).
- `argument-cae.loading` (mark: loading): Route transition pending more than 300 ms: LivingMarkStatus loading with 'Loading the safety case.' (common.loading) under the nav. Page content is prerendered from the snapshot at build, so there is no data fetch (inferred).
- `argument-cae.error-network` (mark: none): Client navigation could not fetch this route: ErrorState network, copy common.error.network, Reload button. Nav stays usable.
- `argument-cae.signed-out` (mark: none): Guest sees the normal render: no sign-in prompt, no cookie, no API request (AC-34). R2 nav shows 'Owner sign-in'.
- `argument-cae.partial` (mark: none): A strategy lacks a block type in the snapshot: schema forbids it (AC-11) so the build fails; the page shows 'Block type: not set' only in the dev build.
- `argument-cae.error-validation` (mark: none): Unknown ?claim= ignored, as GSN view.
- `argument-cae.permission-denied` (mark: none): N/A: every role (guest, signed-in non-owner, owner) may read public pages.
- `argument-cae.offline` (mark: waiting): Loaded page stays readable (snapshot is baked in). OfflineBanner with waiting mark; links to routes not yet fetched fall into error-network. No service worker in R1 (inferred).
- `argument-cae.extreme-content` (mark: none): Block type tags wrap under the strategy text at 375; long strategy text clamps at 6 lines with Show more.

## Interactions
| Trigger | Response | Feedback (<=100 ms) | Error path |
|---|---|---|---|
| Switch to GSN | Navigate to /argument keeping ?claim= | Selected view style | error-network |
| Select a claim | As argument-gsn | As argument-gsn | As argument-gsn |

## Accessibility
As argument-gsn. Block type is text in the node's accessible name ('Argument, block type decomposition'). On arrival with a selection, the selected node is scrolled into view and focus stays on the ViewSwitch.

## Reference screens
argument-gsn
