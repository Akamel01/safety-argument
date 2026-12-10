// Hand-made fixtures for the U6 prototype (ticket 01). Every number here is a placeholder, not a result of any run.
// Replaced by snapshot data in each screen ticket; never ships (a later check scans web/out).
export type Status = "supported" | "unsupported" | "defeated" | "undeveloped";

export const RUN_ID = "fx-run-0001";

export const OUTCOMES = [
  { id: "any", name: "Any injury", benchmark: "Benchmark (adj.)" },
  { id: "airbag", name: "Airbag deployment", benchmark: "Benchmark" },
  { id: "serious", name: "Serious injury or worse", benchmark: "Benchmark" },
] as const;

export const CITIES = [
  { id: "phx", name: "Phoenix", miles: "31.159M" },
  { id: "sf", name: "San Francisco", miles: "18.260M" },
  { id: "la", name: "Los Angeles", miles: "6.448M" },
] as const;

export const BRANCHES = [
  { id: "G-arch", name: "Architectural", developed: false },
  { id: "G-behav", name: "Behavioral", developed: false },
  { id: "G-inservice", name: "In-service operational: collision risk against a human benchmark", developed: true },
  { id: "G-monitor", name: "Continuous monitoring", developed: false },
] as const;

const SPREADS = ["Low benchmark", "Central benchmark", "High benchmark"] as const;
const EVENTS: Record<string, [number, number, number]> = { any: [24, 16, 8], airbag: [8, 7, 2], serious: [0, 2, 0] };
const OBS = { any: ["0.77", "0.88", "1.24"], airbag: ["0.26", "0.38", "0.31"], serious: ["0.00", "0.11", "0.00"] };
const BEN = { any: ["2.09", "8.02", "2.37"], airbag: ["1.42", "2.31", "1.18"], serious: ["0.12", "0.46", "0.14"] };

export const SOURCES = [
  { id: "kusano", cite: "Kusano et al. 2025, rider-only crash and mileage counts", locator: "Table 3 and Table 4", url: "https://arxiv.org/abs/2505.01515", secondary: false },
  { id: "scanlon", cite: "Scanlon et al. 2024, benchmark rates for human drivers", locator: "Table A4", url: "https://arxiv.org/abs/2312.13228", secondary: false },
  { id: "ul4600", cite: "UL 4600 (3rd edition), safety case standard for autonomous products", locator: "", url: "https://users.ece.cmu.edu/~koopman/ul4600/index.html", secondary: true },
] as const;

export type Claim = ReturnType<typeof makeClaim>;

function makeClaim(ci: number, oi: number) {
  const city = CITIES[ci];
  const out = OUTCOMES[oi];
  const status = (out.id === "serious" ? "unsupported" : "supported") as Status;
  const events = EVENTS[out.id][ci];
  return {
    id: `G-${city.id}-${out.id}`,
    city: city.name,
    miles: city.miles,
    outcome: out.name,
    benchmarkLabel: out.benchmark,
    text: `${city.name}: ${out.name.toLowerCase()} rate is below the human benchmark`,
    status,
    events,
    observed: OBS[out.id as keyof typeof OBS][ci],
    benchmark: BEN[out.id as keyof typeof BEN][ci],
    criterion: "Posterior probability that the rate ratio is below one is at least the acceptance threshold, for every benchmark spread in the set.",
    evidence: [SOURCES[0], SOURCES[1]],
    results: SPREADS.map((spread, k) => ({
      spread,
      median: (0.3 + k * 0.25 + (status === "unsupported" ? 0.55 : 0)).toFixed(2),
      interval: `${(0.1 + k * 0.1).toFixed(2)} to ${(0.8 + k * 0.4 + (status === "unsupported" ? 0.9 : 0)).toFixed(2)}`,
      p: (status === "unsupported" ? 0.62 - k * 0.1 : 0.99 - k * 0.02).toFixed(2),
    })),
    defeaters: [
      { id: `D-${ci}${oi}-1`, text: "Under-reporting of human crashes inflates the benchmark", state: "residual" as const },
      { id: `D-${ci}${oi}-2`, text: "Rider-only miles are not a random sample of the operational design domain", state: "eliminated" as const },
    ],
    milesNeeded:
      status === "supported"
        ? null
        : out.id === "serious" && ci === 1
          ? "Not attainable: benchmark uncertainty dominates. More miles alone cannot meet the criterion."
          : `About ${(12 + ci * 7).toFixed(0)}M more rider-only miles are needed if the observed fleet rate continues.`,
    previousStatus: ci === 1 && oi === 1 ? ("unsupported" as Status) : status, // one claim differs from the published run
  };
}

export const CLAIMS = CITIES.flatMap((_, ci) => OUTCOMES.map((_, oi) => makeClaim(ci, oi)));
export const claimById = (id: string) => CLAIMS.find((c) => c.id === id);

export const COUNTS = {
  claims: CLAIMS.length,
  supported: CLAIMS.filter((c) => c.status === "supported").length,
  unsupported: CLAIMS.filter((c) => c.status === "unsupported").length,
  defeated: CLAIMS.filter((c) => c.status === "defeated").length,
  branches: BRANCHES.length,
  undeveloped: BRANCHES.filter((b) => !b.developed).length,
};

export const MN = BRANCHES.map((b) => ({ id: b.id, name: b.name, m: b.developed ? 9 : 0, n: b.developed ? 18 : 0 }));

export const RUNS = ["fx-run-0003", "fx-run-0002", "fx-run-0001"];
export const NEW_RUN = "fx-run-0004";
export const THRESHOLDS = ["0.90", "0.95", "0.99"];

export const STANDARDS = [
  {
    name: "UL 4600",
    note: "edition 3, clause numbers as listed in the fixture",
    rows: [
      { clause: "4.2", title: "Safety case structure", addressed: ["G-phx-any"], relation: "addresses", level: "p" },
      { clause: "8.3", title: "Field data and in-service monitoring", addressed: ["G-phx-any", "G-sf-any"], relation: "partial", level: "toc" },
      { clause: "10.1", title: "Metrics for safety performance", addressed: [], relation: "gap", level: "secondary" },
    ],
  },
  {
    name: "ISO 21448",
    note: "",
    rows: [
      { clause: "6.1", title: "Specification of the intended functionality", addressed: [], relation: "gap", level: "toc" },
      { clause: "10.2", title: "Evaluation of residual risk", addressed: ["G-la-serious"], relation: "partial", level: "op" },
    ],
  },
] as const;

export const DRAFT = {
  claims: [
    { id: "G-sf-serious", change: "changed", note: "Acceptance criterion tightened" },
    { id: "G-la-any", change: "added", note: "New city claim" },
    { id: "G-phx-old", change: "removed", note: "Superseded by G-phx-any" },
  ],
  defeaters: [
    { id: "D-11-1", change: "opened" },
    { id: "D-00-2", change: "closed" },
  ],
  coverage: "Defeater coverage 9 of 18 to 10 of 19 (fixture)",
};
