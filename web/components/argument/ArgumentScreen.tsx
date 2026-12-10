"use client";
// Argument (GSN view) in the state named by ?state= (prototype switch). Root carries data-cell="argument-gsn.<state>".
// Same shape as HomeScreen: Body is pure, so the plain build prerenders the whole page; ?state= is read only in the proto build.
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Extreme } from "@/components/Extreme";
import { StateSwitch } from "@/components/StateSwitch";
import { ErrorState } from "@/components/ui/ErrorState";
import { LivingMarkStatus } from "@/components/ui/LivingMarkStatus";
import { Notice } from "@/components/ui/Notice";
import { OfflineBanner } from "@/components/ui/OfflineBanner";
import { copy } from "@/copy";
import type { Cell } from "@/lib/cells";
import { parseState, SWITCH_ON } from "@/lib/state";
import { ArgumentTree } from "./ArgumentTree";
import { DetailPanel, PanelJump } from "./DetailPanel";
import type { ArgumentData } from "./model";
import { ViewSwitch } from "./ViewSwitch";

export type ArgumentModels = { ideal: ArgumentData; partial?: ArgumentData };

function Body({ state, cells, models }: { state: string; cells: Cell[]; models: ArgumentModels }) {
  const data = (state === "partial" ? models.partial : undefined) ?? models.ideal;
  const page = (
    <div className="page wide">
      <h1>{copy["argument.title"].text}</h1>
      <ViewSwitch current="gsn" />
      <p className="legend">{copy["argument.legend.undeveloped"].text}</p>
      <Extreme on={state === "extreme-content"} />
      <PanelJump data={data} />
      <div className="arg-layout">
        <ArgumentTree data={data} view="gsn" />
        <DetailPanel data={data} />
      </div>
    </div>
  );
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
        <ErrorState variant="network" />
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
  } else if (state === "partial") {
    body = (
      <>
        <div className="page">
          <Notice>{copy["state.argument-gsn.partial"].text}</Notice>
        </div>
        {page}
      </>
    );
  }
  return (
    <div data-cell={`argument-gsn.${state}`} data-mark={mark || undefined}>
      {body}
      <StateSwitch screen="argument-gsn" cells={cells} active={state} />
    </div>
  );
}

function Inner({ cells, models }: { cells: Cell[]; models: ArgumentModels }) {
  const state = parseState(useSearchParams().get("state"), cells.map((c) => c.state));
  return <Body state={state} cells={cells} models={models} />;
}

export function ArgumentScreen(props: { cells: Cell[]; models: ArgumentModels }) {
  // a plain build has no ?state= switch (SWITCH_ON is folded at build): the ideal page, nothing to read on the client
  if (!SWITCH_ON) return <Body state="ideal" cells={[]} models={props.models} />;
  return (
    <Suspense fallback={<Body state="ideal" cells={props.cells} models={props.models} />}>
      <Inner {...props} />
    </Suspense>
  );
}
