// The eight living-mark states (papyrus-home system.md). LivingMarkStatus takes exactly these, no more.
export const MARK_STATES = ["idle", "loading", "thinking", "reading", "searching", "waiting", "developing", "done"] as const;
export type MarkState = (typeof MARK_STATES)[number];
