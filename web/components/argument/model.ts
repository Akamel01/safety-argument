import type { Element, Snapshot } from "@/lib/snapshot.types";
import type { ClaimStatus } from "./ClaimStatusBadge";

// What the argument patterns read from the snapshot (schema/snapshot.schema.json via snapshot.types.ts).
export type ArgumentData = Pick<Snapshot, "elements" | "claims" | "ledger"> & { meta: Pick<Snapshot["meta"], "params" | "sources"> };
export type View = "gsn" | "cae";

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

// a missing result is "Status unavailable", never a guess
export function statusOf(el: Element, claims: ArgumentData["claims"], elements: Element[]): ClaimStatus {
  if (isUndeveloped(el, elements)) return "undeveloped";
  const c = claims[el.id];
  if (!c) return Object.keys(claims).length === 0 ? "no-run" : "error"; // no claim has a status at all: the snapshot has no run
  return c.label ? "too-close-to-call" : c.status;
}
