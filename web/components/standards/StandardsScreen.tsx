"use client";
// Standards, in the state named by ?state= (prototype switch, T015). The root carries data-cell="standards.<state>".
// The pages arrive already built (server side) from the snapshot; this only picks which one to show and wraps the non-ideal states.
// `partial` is the ideal page: the snapshot's own TOC and SECONDARY rows are what make it partial.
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
import type { StandardsModel } from "./model";
import { StandardsPage } from "./StandardsPage";

export type StandardsModels = { ideal: StandardsModel; empty?: StandardsModel; extreme?: StandardsModel };
type Props = { cells: Cell[]; models: StandardsModels };

// Pure: the page in the given state. No hooks, so the plain build prerenders all of it into the static HTML.
function Body({ state, cells, models }: Props & { state: string }) {
  const model = (state === "empty" ? models.empty : state === "extreme-content" ? models.extreme : undefined) ?? models.ideal;
  const page = <StandardsPage model={model} />;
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
        <ErrorState variant="standards" />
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
    <div data-cell={`standards.${state}`} data-mark={mark || undefined}>
      {body}
      <StateSwitch screen="standards" cells={cells} active={state} />
    </div>
  );
}

// Reads ?state= (a client-only value), so it sits in a Suspense boundary whose fallback is the ideal page: the static HTML is the whole page.
function Inner(props: Props) {
  const state = parseState(useSearchParams().get("state"), props.cells.map((c) => c.state));
  return <Body {...props} state={state} />;
}

export function StandardsScreen(props: Props) {
  // a plain build has no ?state= switch (SWITCH_ON is folded at build): the ideal page, with nothing to read on the client
  if (!SWITCH_ON) return <Body {...props} state="ideal" cells={[]} />;
  return (
    <Suspense fallback={<Body {...props} state="ideal" />}>
      <Inner {...props} />
    </Suspense>
  );
}
