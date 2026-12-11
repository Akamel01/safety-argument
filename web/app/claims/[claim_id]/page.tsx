import { join } from "node:path";
import { ClaimScreen } from "@/components/claim/ClaimScreen";
import { buildClaimModel, claimIdsOf } from "@/components/claim/model";
import { cellsFor } from "@/lib/cells";
import { loadSnapshot } from "@/lib/snapshot";
import type { Snapshot } from "@/lib/snapshot.types";
import { SWITCH_ON } from "@/lib/state";

// Proto build only, two cases the full fixture lacks: G-rr-4 again as G-rr-note (zero miles needed plus the `miles_note` that assemble emits),
// and G-collision, a claim above the leaves, linked to evidence.
const withNote = (f: Snapshot): Snapshot => {
  const { miles_needed: _, ...leaf } = f.claims["G-rr-4"].leaf!; // eslint-disable-line @typescript-eslint/no-unused-vars
  return {
    ...f,
    elements: [...f.elements, { ...f.elements.find((e) => e.id === "G-rr-4")!, id: "G-rr-note" }],
    claims: { ...f.claims, "G-collision": { ...f.claims["G-collision"], evidence: ["Sn-ev"] }, "G-rr-note": { ...f.claims["G-rr-4"], leaf: { ...leaf, miles_needed: { value: 0, run_id: f.meta.run_id! }, miles_note: "met under the single-city estimate; pooling across cities keeps it unsupported" } } },
  };
};

// Static: the snapshot is read and checked against schema/snapshot.schema.json at build; a bad snapshot fails the build.
// The proto build also prerenders the claims of the full fixture (every miles-needed case); a plain build never reads it.
const sources = () => {
  const fixture = SWITCH_ON ? loadSnapshot(join(process.cwd(), "../tests/fixtures/snapshot.full.json")) : undefined;
  return [loadSnapshot(), ...(fixture ? [withNote(fixture)] : [])];
};

export const dynamicParams = false;
export const generateStaticParams = () => [...new Set(sources().flatMap(claimIdsOf))].map((claim_id) => ({ claim_id }));

export default async function Page({ params }: { params: Promise<{ claim_id: string }> }) {
  const { claim_id } = await params;
  const model = sources().map((s) => buildClaimModel(s, claim_id)).find(Boolean)!;
  return <ClaimScreen cells={SWITCH_ON ? cellsFor("claim") : []} model={model} />;
}
