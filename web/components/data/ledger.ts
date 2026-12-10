import type { Defeater, Snapshot } from "@/lib/snapshot.types";

export type LedgerRow = Defeater & { branch: string };
const ORDER = { open: 0, residual: 1, eliminated: 2 } as const;

/** Ledger rows with the branch that holds each defeater's target, sorted by status (open, residual, eliminated) then id. */
export function ledgerRows(s: Pick<Snapshot, "elements" | "branches" | "ledger">): LedgerRow[] {
  const byId = new Map(s.elements.map((e) => [e.id, e]));
  const branchOf = new Map<string, string>();
  const walk = (id: string, branch: string) => {
    if (branchOf.has(id)) return;
    branchOf.set(id, branch);
    for (const c of byId.get(id)?.supportedBy ?? []) walk(c, branch);
  };
  for (const b of Object.keys(s.branches)) walk(b, b);
  return s.ledger
    .map((d) => ({ ...d, branch: branchOf.get(d.target) ?? "" }))
    .sort((a, b) => ORDER[a.status] - ORDER[b.status] || a.id.localeCompare(b.id));
}
