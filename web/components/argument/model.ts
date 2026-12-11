import type { Element, Snapshot } from "@/lib/snapshot.types";
import type { ClaimStatus } from "./ClaimStatusBadge";

// What the argument patterns read from the snapshot (schema/snapshot.schema.json via snapshot.types.ts).
export type ArgumentData = Pick<Snapshot, "elements" | "claims" | "ledger"> & {
  meta: Pick<Snapshot["meta"], "params" | "sources"> & { run_id?: string | null }; // run_id null: no published run (the gallery fixture has none to give)
  branches?: Snapshot["branches"];
};
export type View = "gsn" | "cae";

// Only what the argument patterns read, so the client gets no more of the snapshot than it shows (both views).
export const argumentData = (s: Snapshot): ArgumentData => ({ elements: s.elements, claims: s.claims, ledger: s.ledger, meta: { params: s.meta.params, sources: s.meta.sources, run_id: s.meta.run_id }, branches: s.branches });

export const claimIds = (els: Element[]) => els.filter((e) => e.type === "claim").map((e) => e.id);

// the one element nothing points at
export function rootId(els: Element[]) {
  const child = new Set(els.flatMap((e) => [...(e.supportedBy ?? []), ...(e.inContextOf ?? [])]));
  return els.find((e) => !child.has(e.id))!.id;
}

// undeveloped when flagged, or when everything that supports it is (a claim whose only support is an undeveloped strategy)
export function isUndeveloped(el: Element, elements: Element[]): boolean {
  const by = new Map(elements.map((e) => [e.id, e]));
  const walk = (e: Element): boolean => e.undeveloped || ((e.supportedBy ?? []).length > 0 && e.supportedBy!.every((id) => walk(by.get(id)!)));
  return walk(el);
}

// No published run (meta.run_id null): "no-run" for every developed claim, the one rule home also uses.
// With a run, a missing result is "Status unavailable", never a guess.
export function statusOf(el: Element, claims: ArgumentData["claims"], elements: Element[], runId?: string | null): ClaimStatus {
  if (isUndeveloped(el, elements)) return "undeveloped";
  if (runId === null) return "no-run";
  const c = claims[el.id];
  if (!c) return "error";
  return c.label ? "too-close-to-call" : c.status;
}
