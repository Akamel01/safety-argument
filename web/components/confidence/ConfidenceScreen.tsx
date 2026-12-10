"use client";
// Confidence, in the state named by ?state= (prototype switch, T015). The root carries data-cell="confidence.<state>".
// The pages arrive already built (server side) from the snapshot; this only picks which one to show and wraps the non-ideal states.
// The ledger filters ?branch= and ?status= are read here too (proto build only); the ledger ignores a value that is not one of its options.
import { useSearchParams } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Extreme } from "@/components/Extreme";
import { StateSwitch } from "@/components/StateSwitch";
import { ErrorState } from "@/components/ui/ErrorState";
import { LivingMarkStatus } from "@/components/ui/LivingMarkStatus";
import { OfflineBanner } from "@/components/ui/OfflineBanner";
import { copy } from "@/copy";
import type { Cell } from "@/lib/cells";
import { parseState, SWITCH_ON } from "@/lib/state";
import { ConfidencePage } from "./ConfidencePage";
import type { ConfidenceModel } from "./model";

export type ConfidenceModels = { ideal: ConfidenceModel; empty?: ConfidenceModel; partial?: ConfidenceModel; extreme?: ConfidenceModel };
type Props = { cells: Cell[]; models: ConfidenceModels };
type Filter = { branch?: string; status?: string };

// Pure: the page in the given state. No hooks, so the plain build prerenders all of it into the static HTML.
function Body({ state, cells, models, filter }: Props & { state: string; filter?: Filter }) {
  const model = (state === "empty" || state === "partial" ? models[state] : state === "extreme-content" ? models.extreme : undefined) ?? models.ideal;
  const page: ReactNode = <ConfidencePage model={model} filter={filter} />;
  let body = page;
  let mark = "";
  if (state === "loading") {
    mark = "loading";
    body = (
      <div className="page">
        <LivingMarkStatus state="loading" label={copy["common.loading"].text} />
      </div>
    );
  } else if (state === "error-network") {
    body = (
      <div className="page">
        <ErrorState variant="confidence" />
      </div>
    );
  } else if (state === "offline") {
    mark = "waiting";
    body = (
      <>
        <OfflineBanner show />
        {page}
      </>
    );
  } else if (state === "extreme-content") {
    body = (
      <>
        <div className="page">
          <Extreme on />
        </div>
        {page}
      </>
    );
  }
  return (
    <div data-cell={`confidence.${state}`} data-mark={mark || undefined}>
      {body}
      <StateSwitch screen="confidence" cells={cells} active={state} />
    </div>
  );
}

// Reads ?state= and the filters (client-only values), so it sits in a Suspense boundary whose fallback is the ideal page: the static HTML is the whole page.
function Inner(props: Props) {
  const q = useSearchParams();
  const state = parseState(q.get("state"), props.cells.map((c) => c.state));
  return <Body {...props} state={state} filter={{ branch: q.get("branch") ?? undefined, status: q.get("status") ?? undefined }} />;
}

export function ConfidenceScreen(props: Props) {
  // a plain build has no ?state= switch (SWITCH_ON is folded at build): the ideal page, with nothing to read on the client
  if (!SWITCH_ON) return <Body {...props} state="ideal" cells={[]} />;
  return (
    <Suspense fallback={<Body {...props} state="ideal" />}>
      <Inner {...props} />
    </Suspense>
  );
}
