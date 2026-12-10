import { claimStatusWord, type ClaimStatus } from "@/components/argument/ClaimStatusBadge";
import { rootId, statusOf } from "@/components/argument/model";
import { fmt } from "@/components/data/format";
import { copy } from "@/copy";
import { fill } from "@/lib/fill";
import type { Element, Snapshot } from "@/lib/snapshot.types";

// What the home screen shows, worked out once at build from the snapshot (a plain object, so it can cross to the client).
// Statuses are read from snapshot.claims, never computed. "Undeveloped" is the snapshot's own `undeveloped` flag, applied down a branch.
export type HomeRow = { id: string; status: ClaimStatus; events?: string; observed?: string; benchmark?: string };
export type HomeBranch = { el: Element; status: ClaimStatus; developed: boolean; rows: HomeRow[] };
export type HomeModel = {
  runId: string | null;
  top: { el: Element; status: ClaimStatus };
  strategy: Element | null;
  branches: HomeBranch[];
  topLine: string;
  resultsLine: string | null; // null: no results to count (no published run)
  linkRows: boolean;
};

// `linkRows` false for the prototype fixtures, whose claim ids have no claim page to link to.
export function buildHomeModel(snap: Snapshot, linkRows = true): HomeModel {
  const els = new Map(snap.elements.map((e) => [e.id, e]));
  // an id the elements do not list (the empty fixture names claims it does not carry) is a bare claim
  const kids = (e: Element) => (e.supportedBy ?? []).map((id): Element => els.get(id) ?? { id, type: "claim", text: id, undeveloped: false });
  const root = els.get(rootId(snap.elements))!;
  const strategy = kids(root).find((k) => k.type === "strategy") ?? null;
  // claims one step down, looking through strategies
  const claimsBelow = (e: Element): Element[] => kids(e).flatMap((k) => (k.type === "strategy" ? claimsBelow(k) : [k])).filter((k) => k.type === "claim");
  const leaves = (e: Element): Element[] => {
    const below = claimsBelow(e);
    return below.length ? below.flatMap(leaves) : e.type === "claim" ? [e] : [];
  };
  // a branch is undeveloped when it is flagged, or everything under it is
  const undeveloped = (e: Element): boolean => e.undeveloped || (kids(e).length > 0 && kids(e).every(undeveloped));

  const branches: HomeBranch[] = claimsBelow(strategy ?? root).map((el) => {
    const developed = !undeveloped(el);
    const rows = developed ? leaves(el).map((l) => rowOf(l, snap)) : [];
    return { el: developed ? el : { ...el, undeveloped: true }, status: developed ? statusOf(el, snap.claims) : "undeveloped", developed, rows };
  });

  const rows = branches.flatMap((b) => b.rows);
  const counted = rows.filter((r) => r.events !== undefined); // a row with results has a status; one without is not counted
  const n = (s: string) => counted.filter((r) => snap.claims[r.id].status === s).length;
  const hasRun = snap.meta.run_id !== null;
  const status = statusOf(root, snap.claims);
  return {
    runId: snap.meta.run_id,
    top: { el: root, status },
    strategy,
    branches,
    linkRows,
    topLine: fill(copy["home.topclaim"].text, {
      status: claimStatusWord(status),
      undeveloped_count: branches.filter((b) => !b.developed).length,
      branch_count: branches.length,
    }),
    resultsLine: hasRun
      ? fill(copy["home.results"].text, { supported_count: n("supported"), claim_count: rows.length, unsupported_count: n("unsupported"), defeated_count: n("defeated") })
      : null,
  };
}

function rowOf(el: Element, snap: Snapshot): HomeRow {
  const leaf = snap.claims[el.id]?.leaf;
  if (!leaf?.results) return { id: el.id, status: "error" }; // no results: no numbers and no status, never a guess
  return {
    id: el.id,
    status: statusOf(el, snap.claims),
    events: fmt.int(leaf.events.value),
    observed: fmt.rate(leaf.observed.value),
    benchmark: fmt.rate(leaf.benchmark.value),
  };
}
