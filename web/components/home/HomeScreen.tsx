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
import { parseState } from "@/lib/state";
import { HomeHero } from "./HomeHero";
import { HomeOutline } from "./HomeOutline";
import type { HomeModel } from "./model";

export type HomeModels = { ideal: HomeModel; empty?: HomeModel; partial?: HomeModel };

function Inner({ cells, models }: { cells: Cell[]; models: HomeModels }) {
  const state = parseState(useSearchParams().get("state"), cells.map((c) => c.state));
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

export function HomeScreen(props: { cells: Cell[]; models: HomeModels }) {
  return (
    <Suspense fallback={null}>
      <Inner {...props} />
    </Suspense>
  );
}
