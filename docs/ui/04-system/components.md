# Components

Base: shadcn/ui on Radix (ADR 0020, proposed). "shadcn part" names the copied component each one wraps. Tokens are in `tokens/`. States are the eight required: default, hover, focus-visible, active, disabled, loading, error, selected. `n/a` means the state does not exist for that component (reason given); every other cell is a requirement.

Common to all interactive components: focus-visible is the focus ring token (3 px, offset 3); hover and active use `motion.hover`, never `transition: all`; loading shows a living-mark state, never a custom spinner; disabled text is exempt from contrast but must not be the only cue (also `aria-disabled` and a reason where the user can act).

## Shell and navigation

### AppShell (page frame)
Skip link, header (Crown, wordmark, TopNav at 720 and up), `<main id="main">`, footer disclaimer, BottomNav below 720. No shadcn part.
| State | Spec |
|---|---|
| default | Landmarks: banner, navigation (labelled), main, contentinfo |
| hover, active, disabled, selected | n/a: container |
| focus-visible | Skip link is first tab stop and appears on focus |
| loading | n/a: static export, shell is in the HTML |
| error | Hosts ErrorState in `main`; nav stays usable |

### TopNav
Pill group of links: Home, Argument, Confidence, Standards, Methodology, Sources, Owner (R2). shadcn part: none (plain `<ul>` of links).
| State | Spec |
|---|---|
| default | `color.nav.item-fg` on `color.nav.pill-bg` |
| hover | text to `color.text.primary` |
| focus-visible | focus ring |
| active | pressed shade of pill, 120 ms |
| disabled | n/a: links are never disabled |
| loading | n/a |
| error | n/a |
| selected | `aria-current="page"`, filled `color.nav.active-bg` and `active-fg`, weight 600 |

### BottomNav (below 720)
Five items: Home, Argument, Confidence, Methodology, More. Height 56, targets at least 44. More opens a Radix-free page-level list of Sources, Standards and Owner (a route-less disclosure using Collapsible).
States as TopNav; selected adds a 3 px accent bar on top; the bar clears the home-indicator safe area.

### SkipLink
default hidden; focus-visible shows at top left with accent border; other states n/a.

## Actions

### Button (shadcn Button)
Variants: primary (accent fill, pill), secondary (glass, border), ghost (text), destructive is not used (no deletes).
| State | Spec |
|---|---|
| default | height 48, padding 24, pill |
| hover | brightness step, 120 ms |
| focus-visible | ring |
| active | pressed, no layout shift |
| disabled | `aria-disabled`, text-disabled; reason shown next to it |
| loading | label stays, a LivingMarkStatus `developing` or `waiting` precedes it, button inert |
| error | n/a: errors are shown by the form or ErrorState |
| selected | n/a (toggle uses ViewSwitch) |

### Link (inline)
Underlined, `color.accent.default` for external and source links, with an external-link icon and "(opens source)" visually hidden text. States: default, hover (underline thickens), focus-visible, active, disabled n/a, loading n/a, error n/a, selected n/a (`aria-current` on nav only).

### ViewSwitch (GSN view | CAE view)
Two links styled as a segmented control (they are routes `/argument` and `/argument/cae`), not tabs. Keeps the selected claim in the query string.
default, hover, focus-visible, active as Button; selected = `aria-current="page"`; disabled n/a (both views always exist); loading n/a (static); error n/a.

## Argument

### ArgumentTree
Nested `<ul>`; see ADR 0020. Composed of ArgumentNode. Landmark: `<nav aria-label="Argument outline">` on the home page, `<section>` on the argument page.
| State | Spec |
|---|---|
| default | Branches expanded for the developed branch, collapsed for undeveloped ones |
| hover, active | row background glass step |
| focus-visible | ring on the link or toggle, not on the `<li>` |
| disabled | n/a |
| loading | Skeleton-free: the tree is static HTML; client selection state shows LivingMarkStatus `reading` in the detail panel only |
| error | If the snapshot fails the schema at build, the build fails; at runtime n/a |
| selected | The selected claim has `aria-current="true"`, accent left bar and weight 600; scrolled into view |

### ArgumentNode (row)
Node-type tag (Claim, Strategy, Evidence, Context, Assumption, Justification), claim id in mono, text, ClaimStatusBadge, in CAE view a block-type tag, DisclosureToggle when it has children. Context items sit in an "In context of" sub-list.
States as ArgumentTree rows; error n/a; loading n/a. Extreme content: text wraps, ids never truncate, node text clamps at 6 lines at 375 with "Show more" (a button).

### DisclosureToggle
Button with `aria-expanded`, chevron icon rotates 90 degrees over 200 ms (a transition, not an animation). Hit target 44. States: default, hover, focus-visible, active, selected (= expanded), disabled n/a, loading n/a, error n/a.

### ClaimStatusBadge (separate from the living-mark status)
Word, icon and colour, tokens `color.status.*`. Variants (exactly five):
| Variant | Word | Icon | Colour token | Meaning |
|---|---|---|---|---|
| supported | Supported | circle-check | status.supported | criterion met at every spread |
| unsupported | Unsupported | circle-alert | status.unsupported | criterion not met, or an open defeater caps it |
| defeated | Defeated | circle-x | status.defeated | evidence the claim is false at some spread |
| too-close-to-call | Too close to call | circle-ellipsis | status.close | unsupported, and within 2 MCSE of the threshold ("too close to call at this run size") |
| undeveloped | Undeveloped | circle-dashed | status.undeveloped | deliberately not yet supported (a marker, not a computed status) |
States: default; hover, active, disabled, selected n/a (display only; when it sits in a link, the link carries the states); focus-visible n/a; loading shows a dashed placeholder of the same width with text "Status loading" (owner screens only, mark `loading`); error shows "Status unavailable" with circle-help (never a guess).
Rules: the word is always visible; a badge in a table cell is never icon-only; `too-close-to-call` is only for rate-ratio claims.

### DefeaterStatusChip
eliminated, open, residual (words plus icons: shield-check, circle-alert, circle-dot), tokens `color.defeater.*`. Same state rules as ClaimStatusBadge.

### MnCount
"m|n" in mono with the long form "Baconian confidence m|n: m eliminated out of n identified defeaters" in the accessible name. Never a bar, never a percentage. Display only.

### DetailPanel (claim detail)
Sections in order: criterion, evidence (SourceLink list), results (ResultsTable), defeaters, miles needed, context, assumptions, justifications. Sticky side panel at 1280, stacked below the outline at 375.
States: default; loading = LivingMarkStatus `reading`; error = ErrorState; selected n/a (it is the selection result); hover, focus-visible, active, disabled n/a at panel level.

## Data

### DataRow (direction B cells)
Row for one outcome level: label, events, observed rate, benchmark, ClaimStatusBadge. Monospace tabular numerals. At 375 it stacks to label then a two-column definition list.
States: default, hover (row shade), focus-visible (when the row links to a claim), active, selected (current claim), disabled n/a, loading (placeholder cells, mark `loading`), error ("Not available in this run", partial state).

### ResultsTable (shadcn Table)
Per benchmark spread: posterior median, 95% interval, P(RR < 1), status. Caption names the unit. Scrolls inside its own container at 375 with a visible scroll hint and a focusable region (`tabindex="0"`, `role="region"`, labelled).
States: default, loading, error, empty (no results: partial notice); hover, focus-visible on the scroll region; others n/a.

### DefeaterLedger (shadcn Table)
Columns: id, type, target, status (DefeaterStatusChip), reason. Filter by branch and status via native `<select>` (no custom menu). Sorted by status then id.
States: default, hover, focus-visible, loading, error, empty; selected = filtered; disabled n/a.

### CoverageMatrix
Argument coverage and defeater coverage as plain counts; ODD coverage as a table, rows = dimension values, cells = covered or gap with word and icon. States: default, loading, error, empty; interactive states n/a (display only). Variant `standards`: one table per standard, rows = clauses (number, official title, relation word, verification-level word, element links); a row is never empty, a clause nothing addresses reads as a gap; relation and level are words, not colour alone.

### SourceLink
Citation text, locator, URL as a Link, "secondary" tag where flagged. States as Link; error n/a.

### RunList, CompareTable (owner)
RunList: newest 100 runs, id, state, ref, created. CompareTable: per claim, status in this run, status in the published run, difference highlighted with a word ("changed") as well as colour.
States: default, hover, focus-visible, active, selected (current run), loading (mark `loading`), error, empty; disabled n/a.

### DiffList (owner)
Lists added, removed and changed claims, defeaters opened and closed, coverage change. Each change carries the words "added", "removed", "changed", "opened", "closed". States: default, loading, error, empty; interactive states n/a.

## Feedback

### LivingMarkStatus (the status component)
Variants: exactly the eight living-mark states, from papyrus-home. This component draws nothing itself: it places the brand-library mark at `status.mark-size` (20) next to a text label. No new animation, no custom spinner.
| Variant | Used for here |
|---|---|
| idle | owner panel before a run; nothing in progress |
| loading | route data or fetch pending (owner, callback) |
| thinking | not used in R1/R2 (reserved; AI is not part of the product) |
| reading | claim detail fetching its section on selection |
| searching | not used (no search in R1/R2) |
| waiting | blocked on something external: 409 busy run, deploy after publish, offline |
| developing | a model run in progress |
| done | run or publish finished |
States: default (animated per brand library), reduced-motion (static frame), the others n/a: a status is display only. Always paired with a text label; the label is the live-region content (`role="status"`).

### Notice (shadcn Alert)
Variants: info, caution, error. Icon, title-less sentence plus action, `role="status"` (info, caution) or `role="alert"` (error). Used for the disclaimer, partial results, validation summaries. States: default; focus-visible on its action; hover, active on action; disabled, loading, selected n/a; error = the error variant.

### EmptyState
What is empty, then what to do (microcopy.csv `*.empty`). Contains one action. Never a bare "No data". States: default only; action carries Button states.

### ErrorState
Says what happened and what to do; for network errors includes a Reload button. Variants: network, notfound, failed (run), denied. `role="alert"`. States: default; Button states on its action; loading shows `waiting` while retrying.

### OfflineBanner
Sticky top bar, `role="status"`, mark `waiting`, copy key `common.offline` ("You are offline"). Dismiss n/a (it clears itself on reconnect). States: default only.

## Forms (owner, R2)

### Field (shadcn Input, Label)
Label above, hint, input (height 48, radius 12), inline error under the input linked with `aria-describedby`, `aria-invalid` on error. Number inputs use `inputmode="decimal"`, never a spinner widget. Unit and allowed range in the hint.
| State | Spec |
|---|---|
| default | border `color.input.border` |
| hover | border to `color.text.secondary` |
| focus-visible | ring |
| active | n/a (same as focus) |
| disabled | while a run is being submitted |
| loading | n/a (field); the form shows it |
| error | border `color.input.error`, icon, message "what is wrong, what to do" |
| selected | n/a |

### ParameterForm
Fields: threshold, spread set, prior sd of mu, half-normal scale of tau, seed. Submit "Start run". Client range checks mirror the API (AC-38); the server's 422 `fields` map onto the fields. States: default, loading (submitting, mark `developing`), error (field errors plus summary Notice), disabled (busy: 409, mark `waiting`), others n/a.

### PublishDialog (shadcn AlertDialog on Radix)
Confirms "Publishing rebuilds the public site ...". Focus moves to Cancel on open, returns to the Publish button on close, Escape cancels. States: default, loading (publishing, mark `waiting`), error, focus-visible; hover and active on its buttons; disabled on Publish while pending; selected n/a. z-index `z.dialog`.

## Content

### Card (shadcn Card)
Glass surface, radius 20, padding 20. Variants: plain, results (home), section. States: default; hover, active, selected only when the whole card is a link (then it is one link, not nested links); focus-visible; disabled, loading, error n/a (children carry them).

### Footer (disclaimer)
"This is an illustrative case on public data. It is not any company's safety case." (key `common.disclaimer`), link to Sources. Display only.

### Crown
The brand-library Crown, `currentColor`. Never redrawn, never animated except by the living-mark library.
