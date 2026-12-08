# The owner is one Papyrus account id; the API verifies ES256 JWTs against the Papyrus JWKS

The API verifies each Bearer token's ES256 signature against the Papyrus Supabase project's JWKS, and checks `iss`, `aud` and `exp`. It treats the request as the owner only when the token's `sub` equals `OWNER_SUB`, a configuration value on the box. Tests mint their own ES256 keys and serve a stand-in JWKS; live Supabase is never used in tests.

Why: there is exactly one owner and no roles table to maintain, while every Papyrus user can still sign in without gaining anything. Verifying through the JWKS means no shared secret lives on the box.

Considered options: a roles table in SQLite (needless for one person), and Supabase's user endpoint on each request (a network call per request, and a dependency on Supabase being up).
