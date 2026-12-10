import { ledgerRows, type LedgerRow } from "@/components/data/ledger";
import type { Branch, Defeater, OddMatrix, Snapshot } from "@/lib/snapshot.types";

// What the confidence screen shows, worked out once at build from the snapshot (plain objects: they cross to the client).
// m, n, coverage, the ledger and the ODD matrix are the snapshot's own (assembled in Python); this only lays them out, it never recomputes them.
export type Doubt = Pick<Defeater, "id" | "status" | "reason" | "target"> & { targetIsClaim: boolean };
export type BranchCard = { id: string; text: string; m: number; n: number; doubts: Doubt[] };
// kind says which of the snapshot's answers the row has: a number, one of the two reasons, supported (none needed), or nothing (not available)
export type MilesRow = { id: string; kind: "value" | "rate" | "spread" | "supported" | "none"; miles?: number };
export type ConfidenceModel = {
  branches: BranchCard[];
  ledger: LedgerRow[];
  ledgerBranches: string[];
  coverage: { argument?: NonNullable<Snapshot["coverage"]["argument"]>; branches: Record<string, Branch>; odd: OddMatrix };
  miles: MilesRow[]; // empty: the snapshot carries no results to say it from
};

export function buildConfidenceModel(snap: Snapshot): ConfidenceModel {
  const text = new Map(snap.elements.map((e) => [e.id, e.text]));
  const ledger = ledgerRows(snap);
  const byId = new Map(snap.ledger.map((d) => [d.id, d]));
  const branches = Object.entries(snap.branches).map(([id, b]) => ({
    id,
    text: text.get(id) ?? "",
    m: b.m,
    n: b.n,
    doubts: [...b.open, ...b.residual].flatMap((d) => {
      const x = byId.get(d);
      return x ? [{ id: x.id, status: x.status, reason: x.reason, target: x.target, targetIsClaim: x.target in snap.claims }] : [];
    }),
  }));
  const miles = Object.entries(snap.claims).flatMap(([id, c]): MilesRow[] => {
    const l = c.leaf;
    if (!l) return [];
    if (l.miles_needed) return [{ id, kind: "value", miles: l.miles_needed.value }];
    if (l.not_attainable) return [{ id, kind: l.not_attainable === "not attainable at the current rate" ? "rate" : "spread" }];
    return [{ id, kind: c.status === "supported" ? "supported" : "none" }];
  });
  return {
    branches,
    ledger,
    ledgerBranches: Object.keys(snap.branches),
    // no argument coverage and no ODD cells: the coverage section is not available in this run, so it gets no branches either (CoverageMatrix then says so)
    coverage: { argument: snap.coverage.argument, branches: snap.coverage.argument || (snap.odd.cells ?? []).length > 0 ? snap.branches : {}, odd: snap.odd },
    miles,
  };
}
