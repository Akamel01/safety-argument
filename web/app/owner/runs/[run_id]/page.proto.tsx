import { Screen } from "@/components/Screen";
import { cellsFor } from "@/lib/cells";
import { NEW_RUN, RUNS } from "@/lib/fixtures/prototype";

export const dynamicParams = false;
export const generateStaticParams = () => [...RUNS, NEW_RUN].map((run_id) => ({ run_id }));

export default async function Page({ params }: { params: Promise<{ run_id: string }> }) {
  const { run_id } = await params;
  return <Screen id="owner-run" cells={cellsFor("owner-run")} param={run_id} />;
}
