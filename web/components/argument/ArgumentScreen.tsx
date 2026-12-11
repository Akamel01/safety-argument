"use client";
// Argument (GSN or CAE view) in the state named by ?state= (prototype switch). Root carries data-cell="argument-<view>.<state>".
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
import type { ArgumentData, View } from "./model";
import { ViewSwitch } from "./ViewSwitch";

export type ArgumentModels = { ideal: ArgumentData; partial?: ArgumentData };

function Body({ state, cells, models, view }: { state: string; cells: Cell[]; models: ArgumentModels; view: View }) {
  const data = (state === "partial" ? models.partial : undefined) ?? models.ideal;
  const page = (
    <div className="page wide">
      <h1>{copy["argument.title"].text}</h1>
      <ViewSwitch current={view} />
      <p className="legend">{copy["argument.legend.undeveloped"].text}</p>
      <Extreme on={state === "extreme-content"} />
      <PanelJump data={data} />
      <div className="arg-layout">
        <ArgumentTree data={data} view={view} />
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
          <Notice>{copy[`state.argument-${view}.partial`].text}</Notice>
        </div>
        {page}
      </>
    );
  }
  return (
    <div data-cell={`argument-${view}.${state}`} data-mark={mark || undefined}>
      {body}
      <StateSwitch screen={`argument-${view}`} cells={cells} active={state} />
    </div>
  );
}

function Inner({ cells, models, view }: { cells: Cell[]; models: ArgumentModels; view: View }) {
  const state = parseState(useSearchParams().get("state"), cells.map((c) => c.state));
  return <Body state={state} cells={cells} models={models} view={view} />;
}

export function ArgumentScreen(props: { cells: Cell[]; models: ArgumentModels; view: View }) {
  // a plain build has no ?state= switch (SWITCH_ON is folded at build): the ideal page, nothing to read on the client
  if (!SWITCH_ON) return <Body state="ideal" cells={[]} models={props.models} view={props.view} />;
  return (
    <Suspense fallback={<Body state="ideal" cells={props.cells} models={props.models} view={props.view} />}>
      <Inner {...props} />
    </Suspense>
  );
}
