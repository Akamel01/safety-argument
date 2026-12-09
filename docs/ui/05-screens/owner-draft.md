# Screen: owner-draft

Route: `/owner/draft` (from routes.csv) · Roles: owner · UI scale: M · Release R2

## Purpose
Show the owner what changed in the case since the latest release.

## Journey steps
| Journey | Step | What the user does here | Success signal |
|---|---|---|---|
| J-6 | J-6.2 | Opens the draft | Diff lists claims, defeaters and coverage changes (AC-44, AC-45) |

## Layout
- 375: Three sections stacked: claims, defeaters, coverage; each item one line with its verb.
- 320: Uses the 375 layout with no horizontal page scroll; wide tables become stacked rows; the GSN outline indents at most 3 levels, then wraps.
- 768: Same, wider.
- 1280: Sections as columns of a 3-column grid for lists under 20 items; otherwise stacked.

## Content and copy
microcopy.csv keys: draft.title, draft.empty, draft.norelease, draft.error.network, draft.section.*, owner.denied, owner.signedout. No lorem; numbers come from the snapshot or API only (AC-13).

## Components
| Component (from components.md) | Variant | States used |
|---|---|---|
| DiffList | three sections | default, loading, error, empty, no-release-tag |
| DefeaterStatusChip | open, eliminated | default |
| Notice, ErrorState, EmptyState | per state | default |

## Data contract
| Field | Source (endpoint or store) | Type | Empty | Loading | Error |
|---|---|---|---|---|---|
| claims added, removed, changed | API GET /draft | ids and text | draft.empty | loading | draft.error.network |
| defeaters opened, closed | API GET /draft | ids | draft.empty | loading | same |
| coverage change per measure | API GET /draft | before, after | partial row | loading | same |

## States
Each row of this screen in `matrix.csv`; id is `<screen>.<state>`.
- `owner-draft.ideal` (mark: none): DiffList for main against the latest release tag: claims added, removed, changed; defeaters opened and closed; coverage change (AC-44, AC-45).
- `owner-draft.empty` (mark: idle): No changes since the latest release (draft.empty).
- `owner-draft.no-release-tag` (mark: idle): No release tag exists yet (API 404 no_release_tag, FR-056): Notice draft.norelease; the case's claims are shown with a link to Argument; no diff.
- `owner-draft.loading` (mark: loading): Diff computing or fetching: LivingMarkStatus loading.
- `owner-draft.error-network` (mark: none): Draft could not load (draft.error.network) with Reload.
- `owner-draft.signed-out` (mark: loading): Redirect to Papyrus sign-in with next=/owner/draft (AC-43); owner.signedout copy meanwhile.
- `owner-draft.partial` (mark: none): Diff returned without the coverage section: other sections show, coverage change shows 'Not available'.
- `owner-draft.error-validation` (mark: none): N/A: the draft view has no input fields.
- `owner-draft.permission-denied-guest` (mark: none): Guest: redirected to sign-in (same as signed-out); no diff shown.
- `owner-draft.permission-denied-user` (mark: none): Signed-in non-owner: owner.denied, Sign out; no diff. API returned 403.
- `owner-draft.offline` (mark: waiting): OfflineBanner with waiting mark; all actions disabled with the reason 'You are offline'; last loaded data stays visible and is labelled as not refreshed.
- `owner-draft.extreme-content` (mark: none): 300 changes: sections show counts, first 20 items each with Show all; claim ids never truncate; changed text shown as two lines (before, after) at 375.

## Interactions
| Trigger | Response | Feedback (<=100 ms) | Error path |
|---|---|---|---|
| Show all in a long section | Expand list | Immediate | n/a |
| Follow a claim id | Navigate to claim (public page) | Pressed | error-network |

## Accessibility
H1 Draft against the latest release; H2 per section. Each item states its change in words. Counts in section headings. Lists are real lists.

## Reference screens
owner-run, confidence
