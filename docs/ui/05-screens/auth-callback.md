# Screen: auth-callback

Route: `/owner/callback` (from routes.csv) · Roles: guest, user, owner · UI scale: M · Release R2

## Purpose
Finish the Papyrus sign-in and send the visitor to the page they asked for.

## Journey steps
| Journey | Step | What the user does here | Success signal |
|---|---|---|---|
| J-7 | J-7.A1 | Returns from Papyrus sign-in | Sent to validated next (owner page), or owner.denied for a non-owner |

## Layout
- 375: A single centred status line with the Crown above; nothing else.
- 320: Uses the 375 layout with no horizontal page scroll; wide tables become stacked rows; the GSN outline indents at most 3 levels, then wraps.
- 768: Same.
- 1280: Same, max width 480.

## Content and copy
microcopy.csv keys: auth.callback.working, auth.callback.error, auth.callback.denied. No lorem; numbers come from the snapshot or API only (AC-13).

## Components
| Component (from components.md) | Variant | States used |
|---|---|---|
| LivingMarkStatus | loading, done | default |
| ErrorState | failed, denied | default |
| Button | Go to Home | all |

## Data contract
| Field | Source (endpoint or store) | Type | Empty | Loading | Error |
|---|---|---|---|---|---|
| code, state, error query params | Papyrus OAuth redirect (ADR 0017) | strings | treated as error | loading | auth.callback.error |
| next | stored before redirect | path | default /owner | n/a | dropped when cross-origin |
| session | Papyrus session client | token (never shown) | n/a | loading | error |

## States
Each row of this screen in `matrix.csv`; id is `<screen>.<state>`.
- `auth-callback.ideal` (mark: done): Sign-in worked as the owner: no UI persists; the browser is sent to the validated next path (default /owner). Shown for at most the exchange time.
- `auth-callback.empty` (mark: none): Arrived with neither code nor error parameter: treated as failure (auth.callback.error).
- `auth-callback.loading` (mark: loading): Exchanging the code (auth.callback.working): LivingMarkStatus loading, role=status.
- `auth-callback.error-network` (mark: none): Token exchange could not reach Papyrus: auth.callback.error with Go to Home; no session stored.
- `auth-callback.signed-out` (mark: none): No session results (user cancelled or code invalid): auth.callback.error with Go to Home and the Owner sign-in link.
- `auth-callback.partial` (mark: none): N/A: sign-in either completes or fails; there is no partial result.
- `auth-callback.error-validation` (mark: none): State mismatch, or next outside this origin or longer than 2048 characters: next is dropped, visitor goes to /owner (AC-43); state mismatch shows auth.callback.error.
- `auth-callback.permission-denied-guest` (mark: none): N/A: reaching the callback without a session is covered by signed-out; a guest never sees data here.
- `auth-callback.permission-denied-user` (mark: none): Signed in, not the owner (auth.callback.denied): Sign out or Go to Home; no data.
- `auth-callback.offline` (mark: waiting): Offline during exchange: auth.callback.error plus OfflineBanner (waiting); Go to Home works once the link is back.
- `auth-callback.extreme-content` (mark: none): N/A: the screen shows only fixed copy; long next values are dropped, never displayed.

## Interactions
| Trigger | Response | Feedback (<=100 ms) | Error path |
|---|---|---|---|
| Page load | Exchange code, check owner, redirect | Status line at once | error or denied copy |

## Accessibility
H1 'Sign-in' visually hidden is not needed: the status line is the H1. role=status for progress, role=alert for errors. Focus moves to the error action. No tokens or ids shown.

## Reference screens
owner-panel (ErrorState), home (shell)
