import { ArgumentScreen } from "@/components/argument/ArgumentScreen";
import { argumentData } from "@/components/argument/model";
import { cellsFor } from "@/lib/cells";
import { loadStateSnapshots } from "@/lib/snapshot";
import { SWITCH_ON } from "@/lib/state";

// Static: the snapshot is read and checked against schema/snapshot.schema.json at build; a bad snapshot fails the build.
// The partial cell shows the empty fixture (a snapshot with no run), loaded only when the build has the ?state= switch.
export default function Page() {
  const { ideal, empty } = loadStateSnapshots();
  return <ArgumentScreen cells={SWITCH_ON ? cellsFor("argument-gsn") : []} view="gsn" models={{ ideal: argumentData(ideal), partial: empty && argumentData(empty) }} />;
}
