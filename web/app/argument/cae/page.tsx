import { ArgumentScreen } from "@/components/argument/ArgumentScreen";
import { argumentData } from "@/components/argument/model";
import { cellsFor } from "@/lib/cells";
import { loadStateSnapshots } from "@/lib/snapshot";
import { SWITCH_ON } from "@/lib/state";

// Static, like the GSN view: the snapshot is read and checked against the schema at build. The schema requires a block type on every
// strategy, so the partial cell (a strategy without one) is made here from the ideal snapshot, and only when the build has the ?state= switch.
export default function Page() {
  const { ideal } = loadStateSnapshots();
  const first = ideal.elements.find((e) => e.type === "strategy");
  const partial = SWITCH_ON ? argumentData({ ...ideal, elements: ideal.elements.map((e) => (e === first ? { ...e, "x-cae-block": undefined } : e)) }) : undefined;
  return <ArgumentScreen view="cae" cells={SWITCH_ON ? cellsFor("argument-cae") : []} models={{ ideal: argumentData(ideal), partial }} />;
}
