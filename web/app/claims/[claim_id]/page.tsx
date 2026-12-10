import { join } from "node:path";
import { ClaimScreen } from "@/components/claim/ClaimScreen";
import { buildClaimModel, claimIdsOf } from "@/components/claim/model";
import { cellsFor } from "@/lib/cells";
import { loadSnapshot } from "@/lib/snapshot";
import { SWITCH_ON } from "@/lib/state";

// Static: the snapshot is read and checked against schema/snapshot.schema.json at build; a bad snapshot fails the build.
// The proto build also prerenders the claims of the full fixture (every miles-needed case); a plain build never reads it.
const sources = () => [loadSnapshot(), ...(SWITCH_ON ? [loadSnapshot(join(process.cwd(), "../tests/fixtures/snapshot.full.json"))] : [])];

export const dynamicParams = false;
export const generateStaticParams = () => [...new Set(sources().flatMap(claimIdsOf))].map((claim_id) => ({ claim_id }));

export default async function Page({ params }: { params: Promise<{ claim_id: string }> }) {
  const { claim_id } = await params;
  const model = sources().map((s) => buildClaimModel(s, claim_id)).find(Boolean)!;
  return <ClaimScreen cells={SWITCH_ON ? cellsFor("claim") : []} model={model} />;
}
