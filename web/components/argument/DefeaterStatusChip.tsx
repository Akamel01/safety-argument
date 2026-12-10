import { CircleAlert, CircleDot, ShieldCheck } from "lucide-react";
import { copy } from "@/copy";

const V = {
  eliminated: { Icon: ShieldCheck, word: copy["common.defeater.eliminated"].text },
  open: { Icon: CircleAlert, word: copy["common.defeater.open"].text },
  residual: { Icon: CircleDot, word: copy["common.defeater.residual"].text },
} as const;
export type DefeaterStatus = keyof typeof V;

export function DefeaterStatusChip({ status }: { status: DefeaterStatus }) {
  const { Icon, word } = V[status];
  return (
    <span className={`defeater-chip defeater-${status}`} data-status={status}>
      <Icon className="ic" strokeWidth={1.5} aria-hidden="true" />
      <span>{word}</span>
    </span>
  );
}
