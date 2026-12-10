import { claimStatusWord, type ClaimStatus } from "@/components/argument/ClaimStatusBadge";
import { isUndeveloped, rootId, statusOf } from "@/components/argument/model";
import { fmt } from "@/components/data/format";
import { copy } from "@/copy";
import { fill } from "@/lib/fill";
import type { Element, Snapshot } from "@/lib/snapshot.types";

// What the home screen shows, worked out once at build from the snapshot (a plain object, so it can cross to the client).
// Statuses are read from snapshot.claims through statusOf (shared with the argument view), never computed here.
export type HomeRow = { id: string; status: ClaimStatus; events?: string; observed?: string; benchmark?: string; miles?: string };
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
  const get = (id: string): Element => {
    const e = els.get(id);
    if (!e) throw new Error(`snapshot links to element ${id}, which it does not carry`); // loadSnapshot already refuses this
    return e;
  };
  const kids = (e: Element) => (e.supportedBy ?? []).map(get);
  const root = get(rootId(snap.elements));
  const strategy = kids(root).find((k) => k.type === "strategy") ?? null;
  // claims one step down, looking through strategies
  const claimsBelow = (e: Element): Element[] => kids(e).flatMap((k) => (k.type === "strategy" ? claimsBelow(k) : [k])).filter((k) => k.type === "claim");
  const leaves = (e: Element): Element[] => {
    const below = claimsBelow(e);
    return below.length ? below.flatMap(leaves) : e.type === "claim" ? [e] : [];
  };
  const hasRun = snap.meta.run_id !== null;
  const status = (e: Element): ClaimStatus => (!hasRun && !isUndeveloped(e, snap.elements) ? "no-run" : statusOf(e, snap.claims, snap.elements));

  const branches: HomeBranch[] = claimsBelow(strategy ?? root).map((el) => {
    const developed = !isUndeveloped(el, snap.elements);
    // no published run: the structure only, no rows and no numbers
    const rows = developed && hasRun ? leaves(el).map((l) => rowOf(l, snap)) : [];
    return { el: { ...el, undeveloped: !developed }, status: status(el), developed, rows };
  });

  const rows = branches.flatMap((b) => b.rows);
  const counted = rows.filter((r) => r.events !== undefined); // a row with results has a status; one without is not counted
  const n = (s: string) => counted.filter((r) => snap.claims[r.id].status === s).length;
  const topStatus = status(root);
  return {
    runId: snap.meta.run_id,
    top: { el: root, status: topStatus },
    strategy,
    branches,
    linkRows,
    topLine: fill(copy["home.topclaim"].text, {
      status: claimStatusWord(topStatus),
      undeveloped_count: branches.filter((b) => !b.developed).length,
      branch_count: branches.length,
    }),
    resultsLine: hasRun
      ? fill(copy["home.results"].text, { supported_count: n("supported"), claim_count: rows.length, unsupported_count: n("unsupported"), defeated_count: n("defeated") })
      : null,
  };
}

function rowOf(el: Element, snap: Snapshot): HomeRow {
  if (isUndeveloped(el, snap.elements)) return { id: el.id, status: "undeveloped" };
  const leaf = snap.claims[el.id]?.leaf;
  if (!leaf?.results) return { id: el.id, status: "error" }; // no results: no numbers and no status, never a guess
  return {
    id: el.id,
    status: statusOf(el, snap.claims, snap.elements),
    events: fmt.int(leaf.events.value),
    observed: fmt.rate(leaf.observed.value),
    benchmark: fmt.rate(leaf.benchmark.value),
    miles: fmt.prob(leaf.miles.value),
  };
}
