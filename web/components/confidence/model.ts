import { milesOf, type Miles } from "@/components/claim/model";
import { ledgerRows, type LedgerRow } from "@/components/data/ledger";
import type { Branch, Defeater, OddMatrix, Snapshot } from "@/lib/snapshot.types";

// What the confidence screen shows, worked out once at build from the snapshot (plain objects: they cross to the client).
// m, n, coverage, the ledger and the ODD matrix are the snapshot's own (assembled in Python); this only lays them out, it never recomputes them.
export type Doubt = Pick<Defeater, "id" | "status" | "reason" | "target"> & { targetIsClaim: boolean };
export type BranchCard = { id: string; text: string; m: number; n: number; doubts: Doubt[] };
// the claim page's own answers (milesOf, FR-017), unsupported claims first
export type MilesRow = { id: string; supported: boolean; lines: Miles[] };
export type ConfidenceModel = {
  branches: BranchCard[];
  ledger: LedgerRow[];
  ledgerBranches: string[];
  claimIds: string[]; // targets that have a claim page
  coverage: { argument?: NonNullable<Snapshot["coverage"]["argument"]>; branches: Record<string, Branch>; odd: OddMatrix };
  miles: MilesRow[]; // empty: the snapshot carries no results to say it from
};

export function buildConfidenceModel(snap: Snapshot): ConfidenceModel {
  const text = new Map(snap.elements.map((e) => [e.id, e.text]));
  const need = (id: string) => {
    const t = text.get(id);
    if (t === undefined) throw new Error(`snapshot has a branch ${id} that is not an element`); // a broken snapshot fails the build
    return t;
  };
  const ledger = ledgerRows(snap);
  const byId = new Map(snap.ledger.map((d) => [d.id, d]));
  const branches = Object.entries(snap.branches).map(([id, b]) => ({
    id,
    text: need(id),
    m: b.m,
    n: b.n,
    doubts: [...b.open, ...b.residual].flatMap((d) => {
      const x = byId.get(d);
      return x ? [{ id: x.id, status: x.status, reason: x.reason, target: x.target, targetIsClaim: x.target in snap.claims }] : [];
    }),
  }));
  const miles = Object.entries(snap.claims)
    .map(([id, c]): MilesRow => ({ id, supported: c.status === "supported", lines: milesOf(c) }))
    .filter((r) => r.lines.length > 0) // no results, or a defeated claim (FR-017 covers unsupported ones only)
    .sort((a, b) => Number(a.supported) - Number(b.supported));
  return {
    branches,
    ledger,
    ledgerBranches: Object.keys(snap.branches),
    claimIds: Object.keys(snap.claims),
    // no argument coverage and no ODD cells: the coverage section is not available in this run, so it gets no branches either (CoverageMatrix then says so)
    coverage: { argument: snap.coverage.argument, branches: snap.coverage.argument || (snap.odd.cells ?? []).length > 0 ? snap.branches : {}, odd: snap.odd },
    miles,
  };
}
