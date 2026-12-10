import { InfoScreen } from "@/components/info/InfoScreen";
import { MethodologyPage } from "@/components/info/MethodologyPage";
import { buildMethodologyModel } from "@/components/info/model";
import { cellsFor } from "@/lib/cells";
import { loadStateSnapshots } from "@/lib/snapshot";
import { SWITCH_ON } from "@/lib/state";

// Static: the snapshot is read and checked against schema/snapshot.schema.json at build; a bad snapshot fails the build.
// `partial` (no published run, so no parameters) is the prototype's empty-run fixture; a plain build never reads it.
export default function Page() {
  const { ideal, empty } = loadStateSnapshots();
  const pages = { ideal: <MethodologyPage model={buildMethodologyModel(ideal)} />, partial: empty && <MethodologyPage model={buildMethodologyModel(empty)} /> };
  return <InfoScreen screen="methodology" errorVariant="methodology" cells={SWITCH_ON ? cellsFor("methodology") : []} pages={pages} />;
}
