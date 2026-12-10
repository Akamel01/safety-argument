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

// a missing result is "Status unavailable", never a guess
export function statusOf(el: Element, claims: ArgumentData["claims"]): ClaimStatus {
  if (el.undeveloped) return "undeveloped";
  const c = claims[el.id];
  return c ? (c.label ? "too-close-to-call" : c.status) : "error";
}
