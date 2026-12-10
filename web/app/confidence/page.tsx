import { ConfidenceScreen } from "@/components/confidence/ConfidenceScreen";
import { buildConfidenceModel } from "@/components/confidence/model";
import { cellsFor } from "@/lib/cells";
import { loadStateSnapshots } from "@/lib/snapshot";
import type { Defeater, Snapshot } from "@/lib/snapshot.types";
import { SWITCH_ON } from "@/lib/state";

// Static: the snapshot is read and checked against schema/snapshot.schema.json at build; a bad snapshot fails the build.
// The prototype's other states are the ideal snapshot cut down: `empty` has no run (no defeaters, ledger, coverage or results), `partial` has the ledger and m|n
// but no coverage and no results, `extreme` has 40 defeaters in the ledger. A plain build builds none of them.
const noRun = (s: Snapshot): Snapshot => ({
  ...s,
  branches: Object.fromEntries(Object.entries(s.branches).map(([id]) => [id, { m: 0, n: 0, open: [], residual: [], coverage: "n/a" as const }])),
  ledger: [],
  coverage: {},
  odd: {},
  claims: Object.fromEntries(Object.entries(s.claims).map(([id, c]) => [id, { ...c, leaf: undefined }])),
});
const noCoverage = (s: Snapshot): Snapshot => ({ ...s, coverage: {}, odd: {}, claims: Object.fromEntries(Object.entries(s.claims).map(([id, c]) => [id, { ...c, leaf: undefined }])) });
const forty = (s: Snapshot): Snapshot => ({
  ...s,
  ledger: Array.from({ length: 40 }, (_, i): Defeater => {
    const d = s.ledger[i % s.ledger.length];
    return { ...d, id: `${d.id}-copy-${i + 1}`, reason: `${d.reason} ${d.reason}` };
  }),
});

export default function Page() {
  const { ideal } = loadStateSnapshots();
  const models = {
    ideal: buildConfidenceModel(ideal),
    empty: SWITCH_ON ? buildConfidenceModel(noRun(ideal)) : undefined,
    partial: SWITCH_ON ? buildConfidenceModel(noCoverage(ideal)) : undefined,
    extreme: SWITCH_ON && ideal.ledger.length > 0 ? buildConfidenceModel(forty(ideal)) : undefined,
  };
  return <ConfidenceScreen cells={SWITCH_ON ? cellsFor("confidence") : []} models={models} />;
}
