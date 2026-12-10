import { CircleAlert, Info, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { copy } from "@/copy";

const V = {
  info: { Icon: Info, role: "status", word: copy["common.notice.info"].text },
  caution: { Icon: TriangleAlert, role: "status", word: copy["common.notice.caution"].text },
  error: { Icon: CircleAlert, role: "alert", word: copy["common.notice.error"].text },
} as const;

// Icon, one sentence and at most one action. The kind is also said in words (visually hidden), never by icon or colour alone.
export function Notice({ variant = "info", action, children }: { variant?: keyof typeof V; action?: ReactNode; children: ReactNode }) {
  const { Icon, role, word } = V[variant];
  return (
    <div className={`notice notice-${variant}`} role={role}>
      <Icon className="ic" strokeWidth={1.5} aria-hidden="true" />
      <p>
        <span className="vh">{word} </span>
        <span className="notice-text">{children}</span>
      </p>
      {action}
    </div>
  );
}
