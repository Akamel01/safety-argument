// The selected claim lives in the query string (?claim=ID), so a view switch or a shared link keeps it (FR-033).
// An id the case does not have is ignored: nothing is selected, no error.
import { useSearchParams } from "next/navigation";

export const CLAIM_PARAM = "claim";
export const PANEL_HEADING_ID = "argument-detail-heading";

export const pickClaim = (raw: string | null, known: readonly string[]) => (raw !== null && known.includes(raw) ? raw : null);
export const withClaim = (path: string, claim: string | null) => (claim ? `${path}?${CLAIM_PARAM}=${encodeURIComponent(claim)}` : path);
export const useSelectedClaim = (known: readonly string[]) => pickClaim(useSearchParams().get(CLAIM_PARAM), known);
