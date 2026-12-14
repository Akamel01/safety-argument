# ASVS 5.0 Level 1 review: the static public site (R1)

Scope: the guest pages built into `web/out` and served as static files (FR-034). They take no input and run no server code, so most chapters are not applicable. The owner API and auth (R2) are covered by SC-014 and are out of scope here. Review date: 2026-12-14 (ticket 28, T125). Reviewed at chapter level of ASVS 5.0; a control that needs an artifact that does not exist yet is an accepted gap with an owner ticket, not a pass.

| ASVS 5.0 chapter | Relevance to the static site | Evidence (test or check) | Status |
|---|---|---|---|
| V1 Encoding and Sanitization | Pages render snapshot text through React, which escapes by default; no HTML from data. | Lint rule `react/no-danger` as an error (ticket 29, T129); `web/tests/copy-scan.spec.ts` | Accepted gap until ticket 29 turns the lint rule on |
| V2 Validation and Business Logic | No form, no server-side input. The only input is the `?claim=` query read client-side to select a node. | `web/tests/e2e/static-only.spec.ts`; `?claim=` handled by `a11y-all.spec.ts` tab-order test | Met |
| V3 Web Frontend Security | CSP, framing, `nosniff`, referrer policy, no inline handler from data. | `web/tests/e2e/csp.spec.ts` and `csp-hashes.mjs` (ticket 29, T126, T128) | Accepted gap until ticket 29 |
| V4 API and Web Service | Guest pages call no API and no Supabase. | `scripts/check_static_site.py` (API URL, `supabase.co`, `localhost` scan); `web/tests/e2e/static-only.spec.ts` | Met |
| V5 File Handling | No upload or download endpoint. | No such route in `web/app`; `check_static_site.py` | Met (not applicable) |
| V6 to V10 Authentication, Session, Authorization, Tokens, OAuth | No sign-in on guest pages; the plain build ships no owner route. | `check_static_site.py` fails on any `fx-run-` owner marker; owner area is R2 (SC-014) | Not applicable |
| V11 Cryptography | No secret, no key, no token in the bundle. | `gitleaks dir web/out` step `gitleaks-out` in `scripts/gate.sh full` | Met |
| V12 Secure Communication | HTTPS only, HSTS. Workers terminates TLS; the header is set by the deploy. | `Strict-Transport-Security` assertion in `csp.spec.ts` (ticket 29) | Accepted gap until ticket 29 |
| V13 Configuration | No secret in the repository or the bundle; pinned, scanned dependencies. | `gitleaks-repo`, `gitleaks-history`, `gitleaks-out`, `osv` steps of `scripts/gate.sh full`; `bundle-secrets.spec.ts` (ticket 29, T192) | Met for scans; bundle spec in ticket 29 |
| V14 Data Protection | No cookie, no storage of personal data, no analytics. | `check_static_site.py` (`Set-Cookie`); `web/tests/e2e/static-only.spec.ts` | Met |
| V15 Secure Coding and Architecture | Static export, no server runtime; dependencies pinned in `web/package-lock.json`. | `npm ci` in CI; `osv` step | Met |
| V16 Security Logging and Error Handling | No server code to log. The 404 page shows no stack or internal detail. | `web/app/not-found.tsx` | Met (not applicable beyond the 404 page) |
| V17 WebRTC | Not used. | none | Not applicable |

Open items are all in ticket 29 (production deploy, CSP, release): V1 lint rule, V3 headers, V12 HSTS. They block the first production deploy, not this ticket.
