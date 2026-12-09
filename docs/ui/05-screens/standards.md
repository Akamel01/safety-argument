# Screen: standards

Route: `/standards` (from routes.csv) · Roles: guest, user, owner · UI scale: M · Release R1

## Purpose
Show which standard clauses each part of the argument addresses, addresses in part, or leaves as a gap, so a reader can probe the mapping to UL 4600 and SOTIF. The view is generated from the snapshot, so it cannot drift from the case (ADR 0022).

## Journey steps
| Journey | Step | What the user does here | Success signal |
|---|---|---|---|
| J-8 | J-8.2 | Opens Standards from the navigation (More on a phone) | One matrix per standard; rows show clause, title, relation, level (FR-047, FR-048) |

## Layout
- 375: Notice first, then one section per standard as a DisclosureToggle, collapsed except the first. Each clause is a definition group: number and title, relation word, level word, element links. No scrolled table.
- 320: Uses the 375 layout with no horizontal page scroll; wide tables become stacked rows; the GSN outline indents at most 3 levels, then wraps.
- 768: Same, wider measure.
- 1280: Left rail with a jump list of standards, content right; each standard a table: clause, title, addresses, in part, gap, level; max width 1280.

## Content and copy
microcopy.csv keys: standards.title, standards.notice.*, standards.relation.*, standards.level.*, standards.row.none, standards.empty, standards.error.network, common.nav.standards. No lorem. Standard names, clause numbers and titles come from the snapshot `standards` section, not from copy files (FR-013); the page never says "conforms to" or "compliant with" (FR-049).

## Components
| Component (from components.md) | Variant | States used |
|---|---|---|
| CoverageMatrix | standards | default, loading, error, empty |
| DisclosureToggle | per standard | collapsed, expanded, focus-visible |
| Notice | illustrative, edition, unchecked | default |
| SourceLink | clause source and SECONDARY source | all link states |
| EmptyState, ErrorState | per state | default |

## Data contract
| Field | Source (endpoint or store) | Type | Empty | Loading | Error |
|---|---|---|---|---|---|
| standards.catalogue[*]: standard, edition, clause, title, source_url | snapshot.standards | strings | standards.empty | n/a | standards.error.network |
| standards.matrices[std].rows[*]: clause, title, level, addresses, partial, gap, source | snapshot.standards | strings, ids, enum | standards.row.none | n/a | same |
| standards.notice | snapshot.standards | string | hidden | n/a | n/a |
| element ids to link | snapshot.elements | ids | hidden | n/a | n/a |

## States
Each row of this screen in `matrix.csv`; id is `<screen>.<state>`.
- `standards.ideal` (mark: none): One CoverageMatrix per standard in scope, each in a DisclosureToggle section: every row shows clause number, official title, the elements that address it, address it in part, or leave a gap, and a verification-level word. Notice standards.notice.illustrative at the top; UL 4600 section shows standards.notice.edition. Elements link to the claim page.
- `standards.empty` (mark: none): Snapshot has no standards references (standards.empty) with Open the argument; no matrix is drawn.
- `standards.loading` (mark: loading): Route transition pending more than 300 ms: LivingMarkStatus loading with 'Loading the safety case.' (common.loading) under the nav. Page content is prerendered from the snapshot at build, so there is no data fetch (inferred).
- `standards.error-network` (mark: none): Standards trace could not load (standards.error.network) with Reload. Nav stays usable.
- `standards.signed-out` (mark: none): Guest sees the normal render: no sign-in prompt, no cookie, no API request (AC-34). R2 nav shows 'Owner sign-in'.
- `standards.partial` (mark: none): Some rows are TOC or SECONDARY and unchecked: Notice standards.notice.unchecked above the matrix, each such row labelled with its level word; a SECONDARY row shows its source (standards.level.secondary). A clause no element addresses reads standards.row.none.
- `standards.error-validation` (mark: none): N/A: no input fields on this screen. An unknown ?standard= in the URL is ignored and all sections show.
- `standards.permission-denied` (mark: none): N/A: every role (guest, signed-in non-owner, owner) may read public pages.
- `standards.offline` (mark: waiting): Loaded page stays readable (snapshot is baked in). OfflineBanner with waiting mark; links to routes not yet fetched fall into error-network. No service worker in R1 (inferred).
- `standards.extreme-content` (mark: none): A standard with 40 or more rows: the table scrolls inside its labelled region at 375 and reflows to definition groups; first 20 rows shown with Show all; 80-character clause titles and a clause with 10 linked elements wrap, ids never truncate; no horizontal page scroll.

## Interactions
| Trigger | Response | Feedback (<=100 ms) | Error path |
|---|---|---|---|
| Expand or collapse a standard | Section opens or closes in place, state announced | Immediate | n/a |
| Follow an element link | Claim or strategy: the claim page (a strategy opens the claim it supports); context, assumption, justification, evidence: the claim they belong to; defeater: its row on `/confidence`; SPI: the monitoring branch on `/argument` | Pressed state | error-network |
| Open a clause source | New tab | Pressed state | browser error |

## Accessibility
H1 Standards; H2 per standard. DisclosureToggle is a button with `aria-expanded`. Relation and level are words, not colour alone. At 375 the table becomes definition groups. Any scroll region is labelled and focusable. Level words are plain text, not tooltips.

## Reference screens
sources, confidence
