"""The sampler settings and diagnostic thresholds of docs/model-spec.md (Sampler, Diagnostics): the one place they live.

No imports, so `assemble` can read them without loading PyMC or ArviZ."""
CHAINS, TUNE, DRAWS, TARGET_ACCEPT, RETRY_TARGET_ACCEPT = 4, 2000, 2500, 0.95, 0.99
RHAT_MAX, ESS_MIN, DIVERGENCES_MAX = 1.01, 400, 0  # R-hat below, bulk and tail ESS above, divergences at most
