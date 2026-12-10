// Labels the microcopy csv has no key for yet (no digits, FR-013). Move into the csv when the IA owner next edits it.
export const labels = {
  viewNav: "Argument view",
  outline: { gsn: "GSN outline", cae: "CAE outline" },
  inContext: "In context of",
  supports: "Supporting elements of",
  showMore: "Show more",
  showLess: "Show less",
  type: {
    gsn: { claim: "Claim", strategy: "Strategy", evidence: "Evidence", context: "Context", assumption: "Assumption", justification: "Justification", "counter-goal": "Counter-claim", "counter-solution": "Counter-evidence" },
    cae: { claim: "Claim", strategy: "Argument", evidence: "Evidence", context: "Context", assumption: "Assumption", justification: "Justification", "counter-goal": "Counter-claim", "counter-solution": "Counter-evidence" },
  },
  panel: {
    title: "Claim details",
    claimPage: "Open claim page",
    criterion: "Posterior probability that the rate ratio is below one is at least {threshold}, at every benchmark spread.",
    context: "Context",
    assumptions: "Assumptions",
    justifications: "Justifications",
    noMiles: "No further miles are needed: this claim is supported.",
    spread: "Spread",
    median: "Posterior median",
    interval: "Interval",
    p: "Probability the rate ratio is below one",
    to: "to",
  },
} as const;
