import { Screen } from "@/components/Screen";
import { cellsFor } from "@/lib/cells";
import { CLAIMS } from "@/lib/fixtures/prototype";

export const dynamicParams = false;
export const generateStaticParams = () => CLAIMS.map((c) => ({ claim_id: c.id }));

export default async function Page({ params }: { params: Promise<{ claim_id: string }> }) {
  const { claim_id } = await params;
  return <Screen id="claim" cells={cellsFor("claim")} param={claim_id} />;
}
