import { fmt } from "@/components/data/format";
import type { MetaSource, Snapshot } from "@/lib/snapshot.types";

// What the methodology and sources screens show, worked out once at build from the snapshot (plain objects: they cross to the client).
// Numbers are the snapshot's own, written out as they are (String), never rounded or recomputed.
export type SourceRow = MetaSource & { usedBy: string[]; areas: ("odd" | "vru")[] };
// The placeholders of methodology.model.sampler; a key the snapshot lacks is left out and the page reads "not available".
export const DIAG_KEYS = ["chains", "tune", "draws", "target_accept", "retry_target_accept", "seed", "rhat_max", "ess_bulk_min", "ess_tail_min", "divergences_max"] as const;
export type DiagVars = Partial<Record<(typeof DIAG_KEYS)[number], string>>;
export type FitRow = { key: string; rhat: string; bulk: string; tail: string; divergences: string; retried: boolean };
export type MethodologyModel = {
  diag: DiagVars;
  fits: FitRow[]; // empty: no per-fit summary in the snapshot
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

// does a source object equal to `s` sit anywhere inside `node`?
function cites(node: unknown, s: MetaSource): boolean {
  if (Array.isArray(node)) return node.some((n) => cites(n, s));
  if (node && typeof node === "object") {
    const o = node as Record<string, unknown>;
    if (typeof o.cite === "string" && typeof o.locator === "string" && typeof o.url === "string" && same(s, o as { cite: string; locator: string; url: string })) return true;
    return Object.values(o).some((v) => cites(v, s));
  }
  return false;
}

// where each source is used: the claims whose leaf cites it, and the ODD matrix and VRU comparison blocks
function sourceRows(snap: Snapshot): SourceRow[] {
  return (snap.meta.sources ?? []).map((s) => ({
    ...s,
    usedBy: Object.entries(snap.claims)
      .filter(([, c]) => cites(c, s))
      .map(([id]) => id)
      .sort(),
    areas: [...(cites(snap.odd, s) ? (["odd"] as const) : []), ...(cites(snap.vru, s) ? (["vru"] as const) : [])],
  }));
}

const str = (v: number | undefined) => (v === undefined ? undefined : String(v));
// cut, never rounded up, so a fit that passes its limit never reads as sitting on it
const cut4 = (v: number) => v.toFixed(8).slice(0, -4);
const GROUPED = new Set<string>(["chains", "tune", "draws", "ess_bulk_min", "ess_tail_min"]);

function diagOf(snap: Snapshot): Pick<MethodologyModel, "diag" | "fits"> {
  const d = snap.meta.diagnostics;
  const vars: Record<string, number | undefined> = { ...d?.sampler, ...d?.thresholds };
  const diag = Object.fromEntries(Object.entries(vars).flatMap(([k, v]) => (v === undefined ? [] : [[k, GROUPED.has(k) ? fmt.int(v) : String(v)]]))) as DiagVars;
  const fits = Object.entries(d?.fits ?? {}).map(([key, f]) => ({
    key,
    rhat: cut4(f.rhat_max),
    bulk: fmt.int(Math.floor(f.ess_bulk_min)),
    tail: fmt.int(Math.floor(f.ess_tail_min)),
    divergences: fmt.int(f.divergences),
    retried: f.retried,
  }));
  return { diag, fits };
}

export function buildMethodologyModel(snap: Snapshot): MethodologyModel {
  const p = snap.meta.params;
  return {
    ...diagOf(snap),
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
