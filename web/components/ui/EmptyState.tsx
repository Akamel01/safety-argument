import type { ReactNode } from "react";

// What is empty, then what to do (microcopy `*.empty`). One action, never a bare "No data".
export function EmptyState({ text, action }: { text: string; action: ReactNode }) {
  return (
    <div className="empty">
      <p>{text}</p>
      {action}
    </div>
  );
}
