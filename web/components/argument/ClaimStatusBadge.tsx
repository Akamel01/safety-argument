import { CircleAlert, CircleCheck, CircleDashed, CircleEllipsis, CircleHelp, CircleX } from "lucide-react";
import { copy } from "@/copy";

// Word, icon and colour together; the word is always visible. Five claim statuses plus the two non-statuses
// (loading, error: owner screens only), and `no-run` (home with no published run). `too-close-to-call` is for rate-ratio claims only.
const V = {
  supported: { Icon: CircleCheck, word: copy["common.status.supported"].text },
  unsupported: { Icon: CircleAlert, word: copy["common.status.unsupported"].text },
  defeated: { Icon: CircleX, word: copy["common.status.defeated"].text },
  "too-close-to-call": { Icon: CircleEllipsis, word: copy["common.status.close"].text },
  undeveloped: { Icon: CircleDashed, word: copy["common.status.undeveloped"].text },
  loading: { Icon: CircleDashed, word: copy["common.status.loading"].text },
  error: { Icon: CircleHelp, word: copy["common.status.unavailable"].text },
  "no-run": { Icon: CircleDashed, word: copy["common.status.norun"].text },
} as const;
export type ClaimStatus = keyof typeof V;
export const claimStatusWord = (status: ClaimStatus) => V[status].word;

export function ClaimStatusBadge({ status }: { status: ClaimStatus }) {
  const { Icon, word } = V[status];
  return (
    <span className={`claim-badge claim-${status}`} data-status={status}>
      <Icon className="ic" strokeWidth={1.5} aria-hidden="true" />
      <span>{word}</span>
    </span>
  );
}
