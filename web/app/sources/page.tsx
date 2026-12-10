import { InfoScreen } from "@/components/info/InfoScreen";
import { buildSourcesModel } from "@/components/info/model";
import { SourcesPage } from "@/components/info/SourcesPage";
import { cellsFor } from "@/lib/cells";
import { loadStateSnapshots } from "@/lib/snapshot";
import { SWITCH_ON } from "@/lib/state";

// Static: the snapshot is read and checked against schema/snapshot.schema.json at build; a bad snapshot fails the build.
// The prototype's `empty` is the empty-run fixture (no sources); its `partial` is the ideal snapshot with the first locator blanked. A plain build builds neither.
export default function Page() {
  const { ideal, empty } = loadStateSnapshots();
  const noLocator = SWITCH_ON ? { ...ideal, meta: { ...ideal.meta, sources: (ideal.meta.sources ?? []).map((s, i) => (i === 0 ? { ...s, locator: "" } : s)) } } : undefined;
  const pages = {
    ideal: <SourcesPage model={buildSourcesModel(ideal)} />,
    empty: empty && <SourcesPage model={buildSourcesModel(empty)} />,
    partial: noLocator && <SourcesPage model={buildSourcesModel(noLocator)} />,
  };
  return <InfoScreen screen="sources" errorVariant="sources" cells={SWITCH_ON ? cellsFor("sources") : []} pages={pages} />;
}
