import { Screen } from "@/components/Screen";
import { cellsFor } from "@/lib/cells";

export default function Page() {
  return <Screen id="standards" cells={cellsFor("standards")} />;
}
