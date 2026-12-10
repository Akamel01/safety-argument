import { ArgumentScreen } from "@/components/argument/ArgumentScreen";
import type { ArgumentData } from "@/components/argument/model";
import { cellsFor } from "@/lib/cells";
import { loadStateSnapshots } from "@/lib/snapshot";
import type { Snapshot } from "@/lib/snapshot.types";
import { SWITCH_ON } from "@/lib/state";

// Only what the argument patterns read, so the client gets no more of the snapshot than it shows.
const argumentData = (s: Snapshot): ArgumentData => ({ elements: s.elements, claims: s.claims, ledger: s.ledger, meta: { params: s.meta.params, sources: s.meta.sources, run_id: s.meta.run_id }, branches: s.branches });

// Static: the snapshot is read and checked against schema/snapshot.schema.json at build; a bad snapshot fails the build.
// The partial cell shows the empty fixture (a snapshot with no run), loaded only when the build has the ?state= switch.
export default function Page() {
  const { ideal, empty } = loadStateSnapshots();
  return <ArgumentScreen cells={SWITCH_ON ? cellsFor("argument-gsn") : []} models={{ ideal: argumentData(ideal), partial: empty && argumentData(empty) }} />;
}
