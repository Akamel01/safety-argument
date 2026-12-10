"use client";
// Home, in the state named by ?state= (prototype switch, T015). The root carries data-cell="home.<state>".
// Non-ideal states use the shared primitives: LivingMarkStatus (loading), ErrorState (error-network), OfflineBanner (offline), Notice.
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
import { HomeHero } from "./HomeHero";
import { HomeOutline } from "./HomeOutline";
import type { HomeModel } from "./model";

export type HomeModels = { ideal: HomeModel; empty?: HomeModel; partial?: HomeModel };

// Pure: the page in the given state. No hooks, so the plain build prerenders all of it into the static HTML.
function Body({ state, cells, models }: { state: string; cells: Cell[]; models: HomeModels }) {
  const model = (state === "empty" || state === "partial" ? models[state] : undefined) ?? models.ideal;
  const page = (
    <div className="layout">
      <HomeHero model={model}>
        <Extreme on={state === "extreme-content"} />
      </HomeHero>
      <HomeOutline model={model} />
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
  } else if (state === "empty" || state === "partial") {
    body = (
      <>
        <div className="page">
          <Notice>{copy[state === "empty" ? "home.empty" : "state.home.partial"].text}</Notice>
        </div>
        {page}
      </>
    );
  }
  return (
    <div data-cell={`home.${state}`} data-mark={mark || undefined}>
      {body}
      <StateSwitch screen="home" cells={cells} active={state} />
    </div>
  );
}

// Reads ?state= (a client-only value), so it sits in a Suspense boundary whose fallback is the ideal page: the static HTML is the whole page.
function Inner({ cells, models }: { cells: Cell[]; models: HomeModels }) {
  const state = parseState(useSearchParams().get("state"), cells.map((c) => c.state));
  return <Body state={state} cells={cells} models={models} />;
}

export function HomeScreen(props: { cells: Cell[]; models: HomeModels }) {
  // a plain build has no ?state= switch (SWITCH_ON is folded at build): the ideal page, with nothing to read on the client
  if (!SWITCH_ON) return <Body state="ideal" cells={[]} models={props.models} />;
  return (
    <Suspense fallback={<Body state="ideal" cells={props.cells} models={props.models} />}>
      <Inner {...props} />
    </Suspense>
  );
}
