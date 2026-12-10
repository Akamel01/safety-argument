import type { MetaSource, Snapshot } from "@/lib/snapshot.types";

// What the methodology and sources screens show, worked out once at build from the snapshot (plain objects: they cross to the client).
// Numbers are the snapshot's own, written out as they are (String), never rounded or recomputed.
export type SourceRow = MetaSource & { usedBy: string[] };
export type MethodologyModel = {
  hasParams: boolean; // false: no published run, the parameter lines read "none yet"
  muSd?: string;
  tauScale?: string;
  seed?: string;
  threshold?: string;
  spreads: string[];
  sources: SourceRow[];
};
export type SourcesModel = { rows: SourceRow[]; anySecondary: boolean; anyNoLocator: boolean };

const same = (a: MetaSource, b: { cite: string; locator: string; url: string }) => a.cite === b.cite && a.locator === b.locator && a.url === b.url;

// the claims whose leaf cites this source for its events, miles or benchmark
function sourceRows(snap: Snapshot): SourceRow[] {
  return (snap.meta.sources ?? []).map((s) => ({
    ...s,
    usedBy: Object.entries(snap.claims)
      .filter(([, c]) => [c.leaf?.events, c.leaf?.miles, c.leaf?.benchmark].some((v) => v && "source" in v && same(s, v.source)))
      .map(([id]) => id)
      .sort(),
  }));
}

const str = (v: number | undefined) => (v === undefined ? undefined : String(v));

export function buildMethodologyModel(snap: Snapshot): MethodologyModel {
  const p = snap.meta.params;
  return {
    hasParams: p.mu_sd !== undefined && p.tau_scale !== undefined && p.threshold !== undefined && (p.spreads?.length ?? 0) > 0,
    muSd: str(p.mu_sd),
    tauScale: str(p.tau_scale),
    seed: str(p.seed),
    threshold: str(p.threshold),
    spreads: (p.spreads ?? []).map(String),
    sources: sourceRows(snap),
  };
}

export function buildSourcesModel(snap: Snapshot): SourcesModel {
  const rows = sourceRows(snap);
  return { rows, anySecondary: rows.some((r) => r.secondary), anyNoLocator: rows.some((r) => !r.locator.trim()) };
}
