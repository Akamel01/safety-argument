# Screen: methodology

Route: `/methodology` (from routes.csv) · Roles: guest, user, owner · UI scale: M · Release R1

## Purpose
Let a reader check the model, priors, acceptance rule and spread set against their sources.

## Journey steps
| Journey | Step | What the user does here | Success signal |
|---|---|---|---|
| J-1 | J-1.A1 | Opens Methodology from a claim | Sections present (AC-31) |

## Layout
- 375: Single column prose, 720 px measure, sections as H2, sources list at the end.
- 320: Uses the 375 layout with no horizontal page scroll; wide tables become stacked rows; the GSN outline indents at most 3 levels, then wraps.
- 768: Same.
- 1280: Prose left at 720 px, sticky contents list right.

## Content and copy
microcopy.csv keys: methodology.title, methodology.section.model, .priors, .rule, .spreads, methodology.error.network. No lorem; numbers come from the snapshot or API only (AC-13).

## Components
| Component (from components.md) | Variant | States used |
|---|---|---|
| Card | section | default |
| SourceLink | citations | all link states |
| Table | spread set | default |

## Data contract
| Field | Source (endpoint or store) | Type | Empty | Loading | Error |
|---|---|---|---|---|---|
| model spec text | web/copy | string | n/a | n/a | n/a |
| priors, acceptance rule, spread set | snapshot.meta (params of the published run; inferred, plan.md does not list it) | object | 'none yet' | n/a | n/a |
| sources | snapshot.meta.sources | citation, URL | hidden | n/a | n/a |

## States
Each row of this screen in `matrix.csv`; id is `<screen>.<state>`.
- `methodology.ideal` (mark: none): Sections: model specification, priors, acceptance rule, benchmark spread set, sources list with primary URLs (AC-31). Prose in 720 px measure; headings in the right-hand contents list at 1280.
- `methodology.empty` (mark: none): N/A: the methodology is static text and is never empty; a missing parameter value falls back to partial.
- `methodology.loading` (mark: loading): Route transition pending more than 300 ms: LivingMarkStatus loading with 'Loading the safety case.' (common.loading) under the nav. Page content is prerendered from the snapshot at build, so there is no data fetch (inferred).
- `methodology.error-network` (mark: none): Methodology could not load (methodology.error.network) with Reload.
- `methodology.signed-out` (mark: none): Guest sees the normal render: no sign-in prompt, no cookie, no API request (AC-34). R2 nav shows 'Owner sign-in'.
- `methodology.partial` (mark: none): Run parameters absent from the snapshot (no published run): text sections show; priors and spread set read 'Set by the published run, none yet'.
- `methodology.error-validation` (mark: none): N/A: no input fields on this screen.
- `methodology.permission-denied` (mark: none): N/A: every role (guest, signed-in non-owner, owner) may read public pages.
- `methodology.offline` (mark: waiting): Loaded page stays readable (snapshot is baked in). OfflineBanner with waiting mark; links to routes not yet fetched fall into error-network. No service worker in R1 (inferred).
- `methodology.extreme-content` (mark: none): Long formulas are set in code blocks that scroll in their own focusable region; headings and citations wrap.

## Interactions
| Trigger | Response | Feedback (<=100 ms) | Error path |
|---|---|---|---|
| Open a source | New tab | Pressed state | browser error |
| Jump to a section from contents | Scroll and focus the heading | Immediate | n/a |

## Accessibility
H1 Methodology, H2 sections, in-page contents is a nav with a label. Code blocks that scroll are focusable regions with a label. Maths is written in text, not images.

## Reference screens
sources, claim
