import { SourceLink } from "@/components/argument/SourceLink";
import type { Miles } from "@/components/claim/model";
import { copy } from "@/copy";
import { fill } from "@/lib/fill";
import { fmt } from "./format";

// One answer to "how many more miles" (FR-017), shared by the claim page and the confidence page: the figure with where it came from,
// a not-attainable reason, the single-city note, held only by an open defeater, none needed, or not available.
export function MilesLine({ m }: { m: Miles }) {
  switch (m.kind) {
    case "needed":
      return (
        <p>
          {fill(copy["claim.milesneeded.value"].text, { miles: fmt.miles(m.value) })}
          {m.source ? <> <SourceLink {...m.source} /></> : m.runId ? <> {fill(copy["claim.input.run"].text, { run_id: m.runId })}</> : null}
        </p>
      );
    case "rate":
      return <p>{copy["claim.milesneeded.notattainable.rate"].text}</p>;
    case "spread":
      return <p>{copy["claim.milesneeded.notattainable.spread"].text}</p>;
    case "note":
      return (
        <p>
          {copy["claim.milesneeded.note"].text}
          {m.runId ? <> {fill(copy["claim.input.run"].text, { run_id: m.runId })}</> : null}
        </p>
      );
    case "defeater":
      return <p>{copy["claim.milesneeded.defeater"].text}</p>;
    case "supported":
      return <p>{copy["argview.panel.nomiles"].text}</p>;
    default:
      return <p>{copy["data.unavailable"].text}</p>;
  }
}
