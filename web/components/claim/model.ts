import type { ClaimStatus } from "@/components/argument/ClaimStatusBadge";
import { isUndeveloped } from "@/components/argument/model";
import type { Element, Leaf, Snapshot, Source } from "@/lib/snapshot.types";

// What the claim page shows for one claim, worked out at build from the snapshot (plain objects: they cross to the client).
// Nothing here is defaulted: a value the snapshot lacks stays undefined and the page says "not available".
export type Item = { id: string; text: string };
export type Supporter = Item & { status: ClaimStatus };
export type Input = { key: "events" | "miles" | "benchmark" | "observed"; value: number; source?: Source; runId?: string };
// every case of FR-017, plus the two no-figure cases: held only by an open defeater, and a claim that is supported
export type Miles = { kind: "needed"; value: number; runId?: string; source?: Source } | { kind: "note"; runId?: string } | { kind: "rate" | "spread" | "defeater" | "supported" | "unavailable" };
export type ClaimModel = {
  id: string;
  text: string;
  status: ClaimStatus;
  undeveloped: boolean;
  marked: boolean; // claims.<id>.undeveloped (or the element's own flag): shown beside the status, which stays the snapshot's
  threshold?: number;
  hasLeaf: boolean;
  inputs: Input[];
  results?: NonNullable<Leaf["results"]>; // undefined: the published run has none for this claim
  spreadStatus: Record<string, ClaimStatus>; // per spread, as the snapshot gives it
  evidence: Item[];
  sources: Source[]; // where the leaf's inputs come from, each once
  supports: Supporter[];
  defeaters: { id: string; status: "eliminated" | "open" | "residual"; reason: string }[];
  miles: Miles[];
  context: Item[];
  assumptions: Item[];
  justifications: Item[];
  branch?: string; // the branch whose residual doubts the claim belongs to
  branchClaims: Item[]; // the claims one step below that branch, for the outline
};

const SPREAD: Record<string, ClaimStatus> = { supported: "supported", unsupported: "unsupported", defeated: "defeated", "too close to call": "too-close-to-call" };
const item = (e: Element): Item => ({ id: e.id, text: e.text });

export function milesOf(claim: Snapshot["claims"][string]): Miles[] {
  const leaf = claim.leaf;
  if (!leaf) return [];
  if (claim.status === "defeated") return []; // FR-017 covers unsupported claims only: nothing to show
  const n = leaf.miles_needed;
  // the note says the closed form already meets the criterion: show it alone, never "about 0 more miles"
  if (leaf.miles_note) return [{ kind: "note", ...(n && "run_id" in n ? { runId: n.run_id } : {}) }];
  const out: Miles[] = [];
  if (n) out.push({ kind: "needed", value: n.value, ...("source" in n ? { source: n.source } : { runId: n.run_id }) });
  if (leaf.not_attainable) out.push({ kind: leaf.not_attainable === "not attainable at the current rate" ? "rate" : "spread" });
  if (out.length) return out;
  const causes = claim.causes ?? [];
  if (causes.length && causes.every((c) => "defeater" in c)) return [{ kind: "defeater" }]; // FR-017: no figure when only an open defeater holds it
  return [{ kind: claim.status === "supported" ? "supported" : "unavailable" }];
}

// The snapshot's own status, with the two rules every screen shares: an undeveloped flag, and no published run.
function statusIn(el: Element, snap: Snapshot): ClaimStatus {
  if (el.undeveloped) return "undeveloped";
  if (snap.meta.run_id === null) return "no-run";
  const c = snap.claims[el.id];
  return !c ? "error" : c.label ? "too-close-to-call" : c.status;
}

export function buildClaimModel(snap: Snapshot, id: string): ClaimModel | undefined {
  const els = new Map(snap.elements.map((e) => [e.id, e]));
  const el = els.get(id);
  if (!el || el.type !== "claim") return undefined;
  const claim = snap.claims[id];
  const leaf = claim?.leaf;
  const evidenceIds = [...(el.supportedBy ?? []), ...(claim?.evidence ?? [])];
  // the branch: this claim or the nearest claim above it that the snapshot has a branch for
  const up = new Map(snap.elements.flatMap((e) => (e.supportedBy ?? []).map((c) => [c, e.id] as const)));
  let branch: string | undefined;
  for (let at: string | undefined = id; at && !branch; at = up.get(at)) if (snap.branches[at]) branch = at;
  const claimsBelow = (e: Element): Element[] => (e.supportedBy ?? []).map((i) => els.get(i)!).flatMap((k) => (k.type === "strategy" ? claimsBelow(k) : [k])).filter((k) => k.type === "claim");
  const around = (type: Element["type"]) => [...new Set([...(el.inContextOf ?? []), ...(claim?.context ?? [])])].map((i) => els.get(i)!).filter((e) => e.type === type).map(item);
  const inputs: Input[] = leaf
    ? (["events", "miles", "benchmark", "observed"] as const).map((key) => {
        const v = leaf[key];
        return { key, value: v.value, ...("source" in v ? { source: v.source } : { runId: v.run_id }) };
      })
    : [];
  return {
    id,
    text: el.text,
    status: statusIn(el, snap),
    undeveloped: el.undeveloped,
    marked: isUndeveloped(el, snap.claims),
    threshold: snap.meta.params.threshold,
    hasLeaf: !!leaf,
    inputs,
    results: leaf?.results,
    spreadStatus: Object.fromEntries(Object.entries(leaf?.results ?? {}).map(([s, r]) => [s, SPREAD[r.status]])),
    evidence: [...new Set(evidenceIds)].map((i) => els.get(i)!).filter((e) => e.type === "evidence").map(item),
    sources: inputs.flatMap((i) => (i.source ? [i.source] : [])).filter((s, i, all) => all.findIndex((t) => t.url === s.url && t.locator === s.locator) === i),
    supports: claimsBelow(el).map((k) => ({ ...item(k), status: statusIn(k, snap) })),
    defeaters: snap.ledger.filter((d) => d.target === id).map((d) => ({ id: d.id, status: d.status, reason: d.reason })),
    miles: claim ? milesOf(claim) : [],
    context: around("context"),
    assumptions: around("assumption"),
    justifications: around("justification"),
    branch,
    branchClaims: branch ? claimsBelow(els.get(branch)!).map(item) : [],
  };
}

export const claimIdsOf = (snap: Snapshot) => snap.elements.filter((e) => e.type === "claim").map((e) => e.id);
