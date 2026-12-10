import { copy } from "@/copy";
import type { MarkState } from "./marks";

// ADR 0020 fallback until papyrus-home#42 ships the living-mark library: the static Crown (/brand/mark.svg) beside a text
// label, one per state. The mark never moves: no motion of any kind (tests/ui/no-new-animation.spec.ts enforces it).
// The label is the role="status" live region. When #42 lands, swap the <img> for the library's state file; the props stay.
// `live={false}` drops the role where a parent already is a live region (OfflineBanner).
export function LivingMarkStatus({ state, label, live = true }: { state: MarkState; label?: string; live?: boolean }) {
  return (
    <span className="lms" role={live ? "status" : undefined} data-mark={state}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="lms-mark" src="/brand/mark.svg" alt="" />
      <span data-label>{label ?? copy[`common.mark.${state}`].text}</span>
    </span>
  );
}
