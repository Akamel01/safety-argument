# Screen: owner-panel

Route: `/owner` (from routes.csv) · Roles: owner · UI scale: M · Release R2

## Purpose
Let the owner change model parameters, start a run and reach runs and the draft.

## Journey steps
| Journey | Step | What the user does here | Success signal |
|---|---|---|---|
| J-5 | J-5.1 | Opens the control panel | Form and runs visible |
| J-5 | J-5.2 | Sets the threshold | Value accepted in range |
| J-5 | J-5.3 | Starts the run | Run id returned (owner.run.started) |
| J-6 | J-6.1 | Opens the control panel | Draft link visible |
| J-7 | J-7.1 | Guest opens /owner | Redirected to sign-in, nothing changes |

## Layout
- 375: ParameterForm on top, RunList below, Draft link; one column; submit button full width.
- 320: Uses the 375 layout with no horizontal page scroll; wide tables become stacked rows; the GSN outline indents at most 3 levels, then wraps.
- 768: Form in a Card, list below.
- 1280: Two columns: form 5/12, RunList 7/12.

## Content and copy
microcopy.csv keys: owner.title, owner.param.*, owner.run.*, owner.error.*, owner.denied, owner.signedout. No lorem; numbers come from the snapshot or API only (AC-13).

## Components
| Component (from components.md) | Variant | States used |
|---|---|---|
| ParameterForm, Field | five fields | all |
| Button | primary | all |
| RunList | newest 100 | default, loading, error, empty |
| Notice, ErrorState, EmptyState | per state | default |
| LivingMarkStatus | idle, loading, developing, waiting | default |

## Data contract
| Field | Source (endpoint or store) | Type | Empty | Loading | Error |
|---|---|---|---|---|---|
| POST /runs body: ref, threshold, spreads[], mu_sd, tau_scale, seed | API /v1/runs | number, number[], int | defaults | developing | 422 fields, 409 |
| GET /runs | API /v1/runs | newest 100 | owner.run.empty | loading | owner.error.network |
| owner identity | Papyrus session | sub | n/a | loading | owner.denied |

## States
Each row of this screen in `matrix.csv`; id is `<screen>.<state>`.
- `owner-panel.ideal` (mark: idle): ParameterForm with defaults (threshold, spread set, prior sd of mu, half-normal scale of tau, seed), RunList of newest runs, link to Draft. Start run returns the run id (owner.run.started) or the existing one (owner.run.existing).
- `owner-panel.empty` (mark: idle): No runs yet (owner.run.empty): form shown, list replaced by EmptyState with Start run.
- `owner-panel.loading` (mark: loading): RunList fetching: LivingMarkStatus loading. After Start run submit: Button loading with developing mark until 202.
- `owner-panel.error-network` (mark: none): API unreachable (owner.error.network): ErrorState with Try again; states the public site is not affected; form disabled.
- `owner-panel.signed-out` (mark: loading): Visitor without a session is redirected to Papyrus sign-in with next=/owner (AC-43); meanwhile owner.signedout shows with loading mark; nothing changes.
- `owner-panel.partial` (mark: none): GET /runs fails but the form works: list shows ErrorState network inline, Start run stays enabled.
- `owner-panel.error-validation` (mark: none): API 422 (AC-38): each bad field marked with its message (owner.error.validation) and a summary Notice; focus moves to the summary; no run started.
- `owner-panel.error-busy` (mark: waiting): API 409, a run is in progress (owner.run.busy): form disabled, Notice with link to the running run.
- `owner-panel.permission-denied-guest` (mark: none): Guest never sees panel content: redirected to sign-in (same as signed-out). API 401 mid-session also redirects.
- `owner-panel.permission-denied-user` (mark: none): Signed-in non-owner (owner.denied): 'Only the owner can use the control panel', Sign out button; no form, no data. API returned 403.
- `owner-panel.offline` (mark: waiting): OfflineBanner with waiting mark; all actions disabled with the reason 'You are offline'; last loaded data stays visible and is labelled as not refreshed.
- `owner-panel.extreme-content` (mark: none): 100 runs in the list (cap): list scrolls in its region at 375, first 20 shown with Show all; seed at maximum 10 digits and 5 spreads fit the form at 320 without horizontal scroll.

## Interactions
| Trigger | Response | Feedback (<=100 ms) | Error path |
|---|---|---|---|
| Start run | POST /runs; 202 to run page, 200 existing notice, 409 busy, 422 fields | Button loading at once (100 ms) | field errors or notice |
| Open a run | Navigate to /owner/runs/<id> | Pressed | error-network |
| Open draft | Navigate to /owner/draft | Pressed | error-network |
| Sign out | End session, go home | Pressed | error-network |

## Accessibility
H1 Control panel. Each field has a visible label, hint with unit and range, inline error linked by aria-describedby. On 422, focus moves to the error summary. Status text in a polite live region. No spinner widgets in number inputs.

## Reference screens
home (shell, cards), confidence (tables)
