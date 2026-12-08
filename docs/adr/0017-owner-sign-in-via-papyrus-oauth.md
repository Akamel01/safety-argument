# Owner sign-in: Papyrus OAuth 2.1 authorization code + PKCE, token in memory

The owner pages register this site as a public OAuth client of the Papyrus Supabase project. Sign-in is authorization code with S256 PKCE: the browser goes to Supabase's authorize endpoint, papyrus-home's existing `/oauth/consent` page signs the user in and approves, and the browser returns with a code that it exchanges for tokens. supabase-js holds the session in memory (`persistSession: false`) and refreshes it automatically, so a reload means signing in again. The API verifies tokens locally against the project JWKS: signature, `exp`, `iss`, `aud` and a `client_id` allowlist (ADR 0012).

Why: this is the Papyrus default (ADR 0007), and papyrus-home already implements the consent step (research/08). Keeping the token in memory limits what an XSS can steal from storage. A static site cannot set HttpOnly cookies.

Operator gates: enable asymmetric (ES256) JWT signing keys on the Papyrus Supabase project (its default is HS256, which has no JWKS); register the OAuth app with its exact redirect URI. Both are settings changes for the operator.

Considered options: reading papyrus-home's own session (impossible across origins), and Cloudflare Access (operator chose Papyrus, ADR 0007).

Status: accepted by the operator, 2026-12-08.
