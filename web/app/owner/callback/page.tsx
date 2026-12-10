import { Screen } from "@/components/Screen";
import { cellsFor } from "@/lib/cells";

export default function Page() {
  return <Screen id="auth-callback" cells={cellsFor("auth-callback")} />;
}
