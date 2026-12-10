# Screen: owner-run

Route: `/owner/runs/[run_id]` (from routes.csv) · Roles: owner · UI scale: M · Release R2

## Purpose
Show one run, compare its claim statuses with the published run, and publish it.

## Journey steps
| Journey | Step | What the user does here | Success signal |
|---|---|---|---|
| J-5 | J-5.4 | Opens the run when it finishes | Run page with state |
| J-5 | J-5.5 | Compares statuses with the published run | Differences highlighted (AC-40) |
| J-5 | J-5.6 | Publishes the run | Confirm then publishing then published |

## Layout
- 375: Header with run id and state, parameters, CompareTable as a list of claim cards, Publish run at the bottom (sticky above BottomNav not used: inline).
- 320: Uses the 375 layout with no horizontal page scroll; wide tables become stacked rows; the GSN outline indents at most 3 levels, then wraps.
- 768: Table with columns.
- 1280: Parameters left rail, CompareTable right, Publish in header.

## Content and copy
microcopy.csv keys: run.title, run.state.*, run.compare.*, run.publish*, run.error.*, owner.denied, owner.signedout. No lorem; numbers come from the snapshot or API only (AC-13).

## Components
| Component (from components.md) | Variant | States used |
|---|---|---|
| CompareTable | 9 claims | default, loading, error, empty |
| ClaimStatusBadge | five | default |
| PublishDialog | confirm | all |
| LivingMarkStatus | loading, developing, waiting, done | default |
| Notice, ErrorState | per state | default |

## Data contract
| Field | Source (endpoint or store) | Type | Empty | Loading | Error |
|---|---|---|---|---|---|
| run: id, params, state, statuses, git sha | API GET /runs/{id} | object | n/a | developing | run.error.notfound, run.error.network |
| comparison with published run | API GET /runs/{id} | per claim pair | run.compare.nopublished | loading | partial row |
| job state | API GET /jobs/{id} | state, log_tail | n/a | developing, waiting | run.state.failed |
| publish | API POST /runs/{id}/publish | 202 job_id | n/a | waiting | 409 not release |

## States
Each row of this screen in `matrix.csv`; id is `<screen>.<state>`.
- `owner-run.ideal` (mark: done): Run id, parameters, per-claim CompareTable of status in this run versus the published run with changes highlighted by word and colour (AC-40), Publish run button. LivingMarkStatus done when finished.
- `owner-run.empty` (mark: idle): No published run to compare (run.compare.nopublished): table replaced by EmptyState with Publish run.
- `owner-run.loading` (mark: developing): Run still running (run.state.running): LivingMarkStatus developing, page polls GET /jobs/{id} every 5 s and updates itself; fetch pending shows loading.
- `owner-run.error-network` (mark: none): Run could not load (run.error.network) with Reload; polling failure keeps the last state and shows OfflineBanner.
- `owner-run.signed-out` (mark: loading): Redirect to Papyrus sign-in with next set to this run path (AC-43); owner.signedout copy meanwhile.
- `owner-run.partial` (mark: none): Run done but the comparison is missing: parameters and statuses of this run shown, CompareTable replaced by Notice 'Comparison not available'.
- `owner-run.error-validation` (mark: none): Publish rejected because the run is not on the latest release (run.error.notrelease, API 409): Notice, Publish disabled with the reason.
- `owner-run.error-failed` (mark: none): Run failed (run.state.failed): reason shown, link Back to control panel; no publish.
- `owner-run.error-notfound` (mark: none): No run with this id (run.error.notfound): ErrorState with Back to control panel.
- `owner-run.publishing` (mark: waiting): Publish confirmed (run.publish.pending): button loading, LivingMarkStatus waiting for the deploy; page polls the job.
- `owner-run.published` (mark: done): Publish finished (run.publish.done): LivingMarkStatus done; link to the public site.
- `owner-run.permission-denied-guest` (mark: none): Guest: redirected to sign-in, never sees run data (same as signed-out). API 401 mid-session also redirects.
- `owner-run.permission-denied-user` (mark: none): Signed-in non-owner: owner.denied, Sign out; no run data. API returned 403.
- `owner-run.offline` (mark: waiting): OfflineBanner with waiting mark; all actions disabled with the reason 'You are offline'; last loaded data stays visible and is labelled as not refreshed. Publish disabled.
- `owner-run.extreme-content` (mark: none): Nine claims by three spreads in CompareTable; long reasons in failure message wrap; run id 12 characters in mono never truncates.

## Interactions
| Trigger | Response | Feedback (<=100 ms) | Error path |
|---|---|---|---|
| Publish run | Open PublishDialog; confirm sends POST | Dialog opens at once | 409 shows run.error.notrelease |
| Back to control panel | Navigate | Pressed | error-network |

## Accessibility
H1 Run <id>. State changes are announced in a polite live region ('Run in progress', 'Run finished'). PublishDialog traps focus, first focus on Cancel, Escape cancels, focus returns to Publish. Changed rows carry the word 'changed'.

## Reference screens
owner-panel, confidence (tables)
