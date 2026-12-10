# 08. Supabase Auth as OAuth 2.1 authorization server

Researched 2026-12-08. Primary sources only (supabase.com/docs) plus local Papyrus files.

## Question

Can Supabase Auth ("OAuth server") act as the authorization server for a third-party client of Papyrus, with a separate FastAPI service as resource server? How are clients registered, what do tokens look like, how are they verified, what does the consent page do, and what limits apply?

## Answer

1. **Registration and grants.** Clients are registered in the dashboard (Authentication > OAuth Apps > Add a new client: name, redirect URIs, client type), or programmatically via `auth.admin.oauth.createClient` or `POST /auth/v1/admin/oauth/clients` with the secret key. Dynamic client registration exists for MCP-compatible clients. Supported grants: `authorization_code` (PKCE mandatory, S256) and `refresh_token` (may rotate; store the newest). Not supported: `client_credentials`, `password`. Public clients (`token_endpoint_auth_method=none`, no secret) and confidential clients (`client_secret_basic` default, or `client_secret_post`; secret shown once) are both supported. Redirect URIs: exact match only, no wildcards, register full URL incl. port; separate from the project's general Redirect URLs.
2. **Token shape.** `access_token` is a Supabase JWT (`token_type` bearer, `expires_in` default 3600 s). Claims: `iss` = `https://<project-ref>.supabase.co/auth/v1`; `aud` = `authenticated` by default (a Custom Access Token Hook can change it, e.g. to the API URL); `sub` = user UUID; `exp`/`iat`; `role`; plus OAuth-specific `client_id`. Scopes (`openid`, `email`, `profile`, `phone`; default `email`; custom scopes not supported yet) only shape ID token and UserInfo data, they do not restrict API/DB access: an OAuth token has the same data access as a session token. Algorithm: the project default is HS256 (legacy shared secret). Asymmetric signing keys (ES256 recommended, RS256 supported, EdDSA "coming soon") must be enabled for JWKS to publish keys; the `openid` scope (ID tokens) requires asymmetric signing and fails under HS256. JWKS: `https://<project-ref>.supabase.co/auth/v1/.well-known/jwks.json`. Discovery: `/.well-known/oauth-authorization-server/auth/v1` and `/auth/v1/.well-known/openid-configuration`. Endpoints: `/auth/v1/oauth/authorize`, `/auth/v1/oauth/token`. Auth code: 10 min, single use, needs PKCE verifier.
3. **Resource server (FastAPI) verification.** Needs asymmetric signing keys. Fetch JWKS, match `kid`/`alg`, verify signature locally (e.g. PyJWT `PyJWKClient`, or the docs' `jose` pattern), then check `exp`, `iss` (exact project issuer), `aud` (expected value, ideally a custom API audience via hook; docs call `aud` validation important for third-party validation), and `client_id` against an allowlist. Do not cache JWKS longer than ~10 min (edge caches 10 min; wait 20 min after rotating or revoking). Avoid verifying with the legacy HS256 secret. There is no documented token introspection or standard revocation endpoint; a HS256 project could only call `GET /auth/v1/user`. Per-user revocation: `auth.oauth.revokeGrant(clientId)` deletes that client's refresh tokens and invalidates its sessions (access JWT stays valid until `exp`).
4. **Authorization path / consent page.** The app hosts the consent UI at the "Authorization Path" set in Authentication > OAuth Server (e.g. `/oauth/consent`), combined with the Site URL. Flow: client sends the user to `/auth/v1/oauth/authorize` (response_type, client_id, redirect_uri, code_challenge, code_challenge_method, state) -> Supabase validates and redirects the browser to the consent page with `authorization_id` -> page ensures the user is signed in (login, preserving the id) -> `getAuthorizationDetails(id)` (client name, redirect URI, scopes; no `authorization_id` in the reply means already consented, follow `redirect_url`) -> `approveAuthorization` / `denyAuthorization` returns `redirect_url` -> browser goes to the client's registered redirect URI with `code` and `state`. The client then POSTs the code to the token endpoint.
5. **Limits.** Feature is in beta; all plans; users who sign in count toward MAU; no separate charge. CORS is not documented on any page read (token endpoint is called server-side by confidential clients; for a browser SPA public client, test CORS before relying on it). Custom scopes unsupported, so per-capability authorization must be done by the resource server (e.g. by `client_id`, or `aud`/claims via a hook), not by scope.

### Existing Papyrus consent page (papyrus-home, read-only review)

- `/oauth/consent` (`app/(site)/oauth/consent/page.tsx`) is a client-side-only Next.js page (static export on Cloudflare Pages; README says it is the configured Authorization Path). Uses supabase-js with `NEXT_PUBLIC_SUPABASE_URL` / anon key.
- Reads `authorization_id`. If no session, `window.location.replace` to `/sign-in?next=/oauth/consent?authorization_id=...` (via `withNext`), so the id survives sign-in.
- Calls `auth.oauth.getAuthorizationDetails(id)`. If the reply has no `authorization_id`, it follows `redirect_url` (already consented). If `isFirstParty(client.id)` (`data/firstParty`) it auto-approves with no screen. Otherwise it shows "Authorize <client name>", the user email, a human-readable scope list (openid, email, profile, phone), the redirect host, and Approve / Deny buttons.
- Decision uses `approveAuthorization` / `denyAuthorization` with `skipBrowserRedirect: true`, then follows the returned `redirect_url` only if its protocol is http(s).
- `lib/returnTo.ts` `safeNext`: accepts `?next=` only for papyrus-ai.net, https `*.papyrus-ai.net` (no port, no userinfo), same-site paths, and localhost in non-production; rejects control chars, backslashes, length over 2048; otherwise falls back to `/`. `withNext(path, next)` appends `?next=` unless next is `/`.
- Tests run against an in-memory stand-in (`standin/server.mjs`), not a live Supabase, so the real flow is unverified end to end.

## Sources

- https://supabase.com/docs/guides/auth/oauth-server (Overview, Supported standards: OAuth 2.1/OIDC provider, mandatory PKCE, dynamic registration for MCP clients, JWT with `client_id`)
- https://supabase.com/docs/guides/auth/oauth-server/getting-started (steps 1 enable and beta note, 2 authorization path, 3 consent page, 4 register clients and client types, 5 redirect URI rules, 6 endpoints, 7 signing keys)
- https://supabase.com/docs/guides/auth/oauth-server/oauth-flows (Authorization Code + PKCE flow, token endpoint, refresh grant, token response, scopes, grant types, revoke grant)
- https://supabase.com/docs/guides/auth/oauth-server/token-security (token claims `iss`, `aud`, `sub`, `exp`, `client_id`; RLS; recommended checks)
- https://supabase.com/docs/guides/auth/signing-keys (algorithms, JWKS URL, caching, external verification)
- https://supabase.com/docs/guides/auth/jwts (verifying in a separate backend, JWKS, claims)
- Local: /Users/akamel/Documents/papyrus-home/README.md ("Papyrus account"), app/(site)/oauth/consent/page.tsx, lib/returnTo.ts

Note: pages were read through a summarising fetch tool, not raw HTML; quoted specifics (e.g. 10-min code expiry, 3600 s default) come from those summaries.

## Confidence

- High: endpoints, grant types, PKCE, client registration, redirect URI exact match, consent flow, JWKS URL, asymmetric requirement for `openid`, local Papyrus page behaviour (read directly).
- Medium: default `aud` = `authenticated` and `iss` format (from token-security example; confirm with a real token from the project); beta status (stated on getting-started only).
- Low / unknown: CORS behaviour; whether the OAuth access token JWT carries a `scope` claim (not shown in docs example); whether a Custom Access Token Hook can set a per-client `aud` for OAuth-issued tokens; rate limits; whether the project's signing key is already asymmetric (must be checked in dashboard).

## Decisions this affects

- Use Supabase OAuth server as the AS for the AV safety case client: confidential client with `authorization_code` + PKCE + refresh; no client_credentials, so machine-to-machine access is not possible this way.
- Enable ES256 signing keys on the Supabase project before relying on JWKS verification; FastAPI verifies locally via JWKS (iss, aud, exp, client_id allowlist, `role`), with JWKS cache of 10 min or less.
- Set a dedicated `aud` (via Custom Access Token Hook) or enforce `client_id` allowlisting in FastAPI, since default `aud=authenticated` is shared with every Papyrus session token and scopes do not restrict access.
- Authorization is the resource server's job (no custom scopes); the app must not trust scope for permissions.
- Reuse the papyrus-home `/oauth/consent` page unchanged; add the new client to `data/firstParty` only if consent screen should be skipped (decision for operator; default: show consent). Register exact redirect URIs per environment.
- Beta status and undocumented CORS are risks to note in the plan; test with a real client against live Supabase (current tests use a stand-in only).
