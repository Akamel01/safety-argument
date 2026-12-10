import { HomeScreen } from "@/components/home/HomeScreen";
import { buildHomeModel } from "@/components/home/model";
import { cellsFor } from "@/lib/cells";
import { loadStateSnapshots } from "@/lib/snapshot";
import { SWITCH_ON } from "@/lib/state";

// Static: the snapshot is read and checked against schema/snapshot.schema.json at build; a bad snapshot fails the build.
export default function Page() {
  const { ideal, empty, partial } = loadStateSnapshots();
  const models = { ideal: buildHomeModel(ideal), empty: empty && buildHomeModel(empty, false), partial: partial && buildHomeModel(partial, false) };
  return <HomeScreen cells={SWITCH_ON ? cellsFor("home") : []} models={models} />;
}
