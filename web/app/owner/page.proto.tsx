// R2 stub (T2): fixture owner page, no auth, no API.
import { Screen } from "@/components/Screen";
import { cellsFor } from "@/lib/cells";

export default function Page() {
  return <Screen id="owner-panel" cells={cellsFor("owner-panel")} />;
}
