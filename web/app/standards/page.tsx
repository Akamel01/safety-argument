import { buildStandardsModel } from "@/components/standards/model";
import { StandardsScreen } from "@/components/standards/StandardsScreen";
import { cellsFor } from "@/lib/cells";
import { loadStateSnapshots } from "@/lib/snapshot";
import type { Snapshot } from "@/lib/snapshot.types";
import { SWITCH_ON } from "@/lib/state";

// Static: the snapshot is read and checked against schema/snapshot.schema.json at build; a bad snapshot fails the build.
// The prototype's `empty` is the empty-run fixture (no standards section content). Its `extreme-content` is the ideal snapshot with a first standard of 45 clauses,
// one with an 80-plus character title and one with ten linked elements. A plain build builds neither.
const extreme = (s: Snapshot): Snapshot => {
  const matrices = s.standards.matrices ?? {};
  const [std, m] = Object.entries(matrices)[0] ?? [];
  if (!std || !m || m.rows.length === 0) return s;
  const claims = s.elements.filter((e) => e.type === "claim").map((e) => e.id);
  const catalogue = { ...s.standards.catalogue };
  const rows = Array.from({ length: 45 }, (_, i) => {
    const base = m.rows[i % m.rows.length];
    const clause = `${base.clause}-x${i + 1}`;
    catalogue[`${std}:${clause}`] = { ...catalogue[`${std}:${base.clause}`], clause };
    return {
      ...base,
      clause,
      title: i === 0 ? `${base.title} ${"A clause title long enough to wrap onto several lines at the phone width ".repeat(2)}` : base.title,
      addresses: i === 0 ? claims.slice(0, 10) : base.addresses,
    };
  });
  return { ...s, standards: { ...s.standards, catalogue, matrices: { ...matrices, [std]: { rows } } } };
};

export default function Page() {
  const { ideal, empty } = loadStateSnapshots();
  const models = {
    ideal: buildStandardsModel(ideal),
    empty: empty && buildStandardsModel(empty),
    extreme: SWITCH_ON ? buildStandardsModel(extreme(ideal)) : undefined,
  };
  return <StandardsScreen cells={SWITCH_ON ? cellsFor("standards") : []} models={models} />;
}
