import { copy } from "@/copy";
import { fill } from "@/lib/fill";

// Baconian confidence "m|n": the long form is the accessible text. Never a bar, never a percentage. 0|0 is stated, not hidden.
export function MnCount({ m, n }: { m: number; n: number }) {
  const long = fill(copy[n === 0 ? "confidence.mn.zero" : "confidence.mn"].text, { m, n });
  return (
    <span className="mn">
      <span aria-hidden="true">
        {m}|{n}
      </span>
      <span className="vh">{long}</span>
    </span>
  );
}
