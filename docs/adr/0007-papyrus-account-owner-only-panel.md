# Guests read everything; the owner signs in with the Papyrus account

Guests need no account and see the whole argument, methodology, sources, calculations, rationale and the published run, read-only. The owner (the operator) signs in with the shared Papyrus account: Supabase Auth with OAuth 2.1, where papyrus-home hosts sign-in and this app is an OAuth client. The owner's sign-in gives access to the control panel (change model parameters, start runs, publish a run) and to the draft view with its diff against the last release. There is one role beyond guest.

Why: it is the Papyrus default, and it is the operator's choice (2026-12-08). Keeping guest access open preserves the portfolio use, where interviewers must not hit a login.

Considered options: Cloudflare Access on a /draft route (simpler, but a departure from the Papyrus default), and gating the whole site (breaks the portfolio use).

Consequences: auth work is risk tier T2. A papyrus-home job, which registers the OAuth client and its redirect URLs, must land before release.
