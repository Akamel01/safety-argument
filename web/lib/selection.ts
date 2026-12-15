// The selected claim lives in the query string (?claim=ID), so a view switch or a shared link keeps it (FR-033).
// An id the case does not have is ignored: nothing is selected, no error.
import { useSyncExternalStore } from "react";

export const CLAIM_PARAM = "claim";
export const PANEL_HEADING_ID = "argument-detail-heading";

export const pickClaim = (raw: string | null, known: readonly string[]) => (raw !== null && known.includes(raw) ? raw : null);
export const withClaim = (path: string, claim: string | null) => (claim ? `${path}?${CLAIM_PARAM}=${encodeURIComponent(claim)}` : path);

// Not useSearchParams: on a static export that bails the whole boundary out to client rendering, which throws the prerendered
// tree away after hydration (LCP 5 s under the phone budget, a layout shift). The server snapshot is "nothing selected", which
// is what the static HTML shows; the real value lands in place after hydration. Next's router changes the URL with the
// browser's pushState and replaceState, which fire no event, so those two are wrapped to notify. The global wrap is intentional
// (a static site owns its window) and idempotent: the `wrapped` flag makes it happen once however many components subscribe.
const listeners = new Set<() => void>();
let wrapped = false;
function subscribe(notify: () => void) {
  if (!wrapped) {
    wrapped = true;
    for (const m of ["pushState", "replaceState"] as const) {
      const orig = window.history[m];
      window.history[m] = function (this: unknown, ...args: [unknown, string, (string | URL | null)?]) {
        const r = orig.apply(this, args);
        listeners.forEach((l) => l());
        return r;
      };
    }
  }
  listeners.add(notify);
  addEventListener("popstate", notify);
  return () => {
    listeners.delete(notify);
    removeEventListener("popstate", notify);
  };
}
export const useClaimParam = () => useSyncExternalStore(subscribe, () => new URLSearchParams(location.search).get(CLAIM_PARAM), () => null);
export const useSelectedClaim = (known: readonly string[]) => pickClaim(useClaimParam(), known);
