// Fixture for the argument patterns (ticket 06), in snapshot shape and built from the prototype fixtures. Placeholder values, not results;
// ticket 15 replaces it with the assembled snapshot. Never ships (the patterns reach it only through the dev gallery).
import type { ArgumentData } from "@/components/argument/model";
import type { Element } from "@/lib/snapshot.types";
import { BRANCHES, CITIES, CLAIMS, OUTCOMES, RUN_ID, SOURCES } from "./prototype";

const run = (value: number) => ({ value, run_id: RUN_ID });
// the two placeholder sources, in the shape the real snapshot gives a leaf's inputs
const src = SOURCES.slice(0, 2).map((x) => ({ cite: x.cite, locator: x.locator, url: `https://example.org/fixture/${x.id}` }));
const sourced = (value: number, i: number) => ({ value, source: src[i] });
const SPREADS = [0, 0.2, 0.4];
const LONG =
  "Rate ratio below one for rider-only service in Los Angeles, serious injury or worse, judged against every benchmark spread in the set with the benchmark's own uncertainty carried through, so that a thin observed record cannot pass on the strength of the central benchmark alone.";

const rate: Element[] = CLAIMS.map((c) => ({
  id: c.id,
  type: "claim",
  text: c.id === "G-la-serious" ? LONG : c.text,
  undeveloped: false,
  ...(c.id === "G-phx-any" ? { inContextOf: ["C-phx-any", "A-phx-any", "J-phx-any"] } : {}),
}));

const elements: Element[] = [
  { id: "G-top", type: "claim", text: "The fleet is acceptably safe in its operational design domain", undeveloped: false, supportedBy: ["S-branches"], inContextOf: ["C-scope"] },
  { id: "S-branches", type: "strategy", text: "Argue over four branches", undeveloped: false, "x-cae-block": "decomposition", supportedBy: BRANCHES.map((b) => b.id) },
  ...BRANCHES.map((b): Element => ({
    id: b.id,
    type: "claim",
    text: b.name,
    undeveloped: !b.developed,
    ...(b.developed ? { supportedBy: CITIES.map((c) => `S-${c.id}`) } : {}),
  })),
  ...CITIES.map((c): Element => ({
    id: `S-${c.id}`,
    type: "strategy",
    text: `Argue per outcome in ${c.name}`,
    undeveloped: false,
    "x-cae-block": "decomposition",
    supportedBy: OUTCOMES.map((o) => `G-${c.id}-${o.id}`),
  })),
  ...rate,
  { id: "C-scope", type: "context", text: "Rider-only service in three cities", undeveloped: false },
  { id: "C-phx-any", type: "context", text: "Public crash and mileage counts for Phoenix", undeveloped: false },
  { id: "A-phx-any", type: "assumption", text: "Reported crashes are a complete count of events", undeveloped: false },
  { id: "J-phx-any", type: "justification", text: "A rate ratio below one at every benchmark spread is the acceptance rule", undeveloped: false },
  ...SOURCES.slice(0, 2).map((s): Element => ({ id: s.id, type: "evidence", text: s.cite, undeveloped: false })),
];

const claims: ArgumentData["claims"] = { "G-top": { status: "unsupported" }, "G-inservice": { status: "unsupported" } };
CLAIMS.forEach((c, i) => {
  const ci = Math.floor(i / OUTCOMES.length);
  claims[c.id] = {
    status: c.status === "supported" ? "supported" : "unsupported",
    leaf: {
      events: sourced(c.events, 0),
      miles: sourced(1, 0),
      observed: run(Number(c.observed)),
      benchmark: sourced(Number(c.benchmark), 1),
      results: Object.fromEntries(
        c.results.map((r, k) => {
          const p = Number(r.p);
          const [lo, hi] = r.interval.split(" to ").map(Number);
          return [SPREADS[k], { median: Number(r.median), interval: [lo, hi], p_lt1: p, p_gt1: 1 - p, mcse: 0.01, ess_i: 4000, n_lt1: Math.round(p * 4000), status: p - 0.02 >= 0.95 ? ("supported" as const) : ("unsupported" as const), run_id: RUN_ID }];
        }),
      ),
      ...(c.status === "supported"
        ? {}
        : c.id === "G-sf-serious"
          ? { not_attainable: "not attainable: benchmark uncertainty dominates" as const }
          : { miles_needed: run((12 + ci * 7) * 1e6) }),
    },
  };
});

export const ARGUMENT: ArgumentData = {
  meta: {
    params: { threshold: 0.95, spreads: SPREADS },
    sources: SOURCES.slice(0, 2).map((s) => ({ cite: s.cite, locator: s.locator, url: `https://example.org/fixture/${s.id}`, secondary: s.secondary })),
  },
  elements,
  claims,
  ledger: [
    { id: "D-00-1", type: "undermining", target: "G-phx-any", status: "residual", reason: "Under-reporting of human crashes inflates the benchmark" },
    { id: "D-00-2", type: "rebutting", target: "G-phx-any", status: "eliminated", reason: "Rider-only miles are not a random sample of the operational design domain" },
    { id: "D-22-1", type: "undermining", target: "G-la-serious", status: "open", reason: "Too few events to separate the fleet rate from the benchmark" },
  ],
};

// Eight claims nested one inside the next, to show the indent cap (argument-gsn.md, extreme-content).
const NAMES = ["one", "two", "three", "four", "five", "six", "seven", "eight"];
export const DEEP: ArgumentData = {
  meta: { params: { threshold: 0.95, spreads: SPREADS } },
  ledger: [],
  claims: Object.fromEntries(NAMES.map((_, i) => [`G-d${i + 1}`, { status: "unsupported" as const }])),
  elements: NAMES.map((n, i): Element => ({
    id: `G-d${i + 1}`,
    type: "claim",
    text: `Claim at nesting level ${n}`,
    undeveloped: false,
    ...(i < 7 ? { supportedBy: [`G-d${i + 2}`] } : {}),
  })),
};
