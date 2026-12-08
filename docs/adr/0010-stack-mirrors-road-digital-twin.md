# Stack follows road-digital-twin: Python + PyMC, static Next.js on Workers, FastAPI behind its own tunnel

The case tooling and the model are a Python package (`safetycase`, managed with uv). The model uses PyMC. The public site is a Next.js static export served by Cloudflare Workers static assets at safety-argument.papyrus-ai.net. The owner API is FastAPI in a compose service on the box, exposed at safety-api.papyrus-ai.net through its own Cloudflare tunnel (`safety`). The publish job rebuilds the snapshot and the site, then runs `wrangler deploy`.

Why: road-digital-twin already runs exactly this shape in production on the same box and domain (its `web/wrangler.jsonc`, `docs/runbooks/site-auto-publish.md` and `twin-api-tunnel.md`), so the deploy, the tunnel and the publish runbooks are known to work. PyMC is the standard, recognisable tool for a hierarchical Bayesian model that the operator will explain in interviews.

Considered options: Stan through cmdstanpy (heavier toolchain on the box), plain-numpy importance sampling (less standard, harder to defend), and Cloudflare Pages (the twin moved to Workers static assets).

Consequences: Librarian's `sme_tunnel` is never touched. Creating the `safety-api` DNS record needs the operator's approval.
