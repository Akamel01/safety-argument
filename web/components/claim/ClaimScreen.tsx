"use client";
// Claim, in the state named by ?state= (prototype switch, T015). The root carries data-cell="claim.<state>".
// Same shape as HomeScreen: Body is pure, so the plain build prerenders the whole page; ?state= is read only in the proto build.
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Extreme } from "@/components/Extreme";
import { StateSwitch } from "@/components/StateSwitch";
import { ErrorState } from "@/components/ui/ErrorState";
import { LivingMarkStatus } from "@/components/ui/LivingMarkStatus";
import { OfflineBanner } from "@/components/ui/OfflineBanner";
import { copy } from "@/copy";
import type { Cell } from "@/lib/cells";
import { parseState, SWITCH_ON } from "@/lib/state";
import { ClaimPage } from "./ClaimPage";
import type { ClaimModel } from "./model";

type Props = { cells: Cell[]; model: ClaimModel };

function Body({ state, cells, model }: Props & { state: string }) {
  // the two data states are the ideal claim with the part removed: no evidence and no defeaters; no results
  const shown = state === "empty" ? { ...model, evidence: [], sources: [], defeaters: [], inputs: model.inputs.map((i) => ({ ...i, source: undefined })) } : state === "partial" ? { ...model, results: undefined, miles: [] } : model;
  const page = (
    <>
      {state === "extreme-content" ? <div className="page"><Extreme on /></div> : null}
      <ClaimPage model={shown} />
    </>
  );
  let body = page;
  let mark = "";
  if (state === "loading") {
    mark = "reading";
    body = (
      <div className="page">
        <LivingMarkStatus state="reading" label={copy["common.loading"].text} />
      </div>
    );
  } else if (state === "error-network") {
    body = (
      <div className="page">
        <ErrorState variant="network" />
      </div>
    );
  } else if (state === "error-validation") {
    body = (
      <div className="page">
        <h1 className="vh">{copy["claim.error.notfound"].text}</h1>
        <ErrorState variant="claimNotfound" />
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
  }
  return (
    <div data-cell={`claim.${state}`} data-mark={mark || undefined}>
      {body}
      <StateSwitch screen="claim" cells={cells} active={state} />
    </div>
  );
}

function Inner(props: Props) {
  const state = parseState(useSearchParams().get("state"), props.cells.map((c) => c.state));
  return <Body {...props} state={state} />;
}

export function ClaimScreen(props: Props) {
  // a plain build has no ?state= switch (SWITCH_ON is folded at build): the ideal page, nothing to read on the client
  if (!SWITCH_ON) return <Body {...props} state="ideal" cells={[]} />;
  return (
    <Suspense fallback={<Body {...props} state="ideal" />}>
      <Inner {...props} />
    </Suspense>
  );
}
