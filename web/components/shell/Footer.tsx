import { copy } from "@/copy";
import { SWITCH_ON } from "@/lib/state";

// The prototype note belongs to the prototype build only (the state switch is on): home and the argument page read the assembled snapshot.
export function Footer() {
  return (
    <footer className="foot-site">
      <p>{copy["common.disclaimer"].text}</p>
      {SWITCH_ON ? <p className="proto">{copy["common.prototype"].text}</p> : null}
    </footer>
  );
}
