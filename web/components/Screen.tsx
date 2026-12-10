"use client";
// Wraps a screen's ideal view in the state named by ?state=. Root carries data-cell="<screen>.<state>" (T014).
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import type { Cell } from "@/lib/cells";
import { STATE_COPY } from "@/lib/copy";
import { parseState } from "@/lib/state";
import { StateSwitch } from "./StateSwitch";
import { ActionLink, LivingMarkStatus, Notice } from "./ui";
import { VIEWS } from "./views";

function Inner({ id, cells, param }: { id: string; cells: Cell[]; param?: string }) {
  const state = parseState(useSearchParams().get("state"), cells.map((c) => c.state));
  const View = VIEWS[id];
  const ideal = <View param={param} extreme={state === "extreme-content"} />;
  const spec = state === "ideal" ? undefined : (STATE_COPY[`${id}.${state}`] ?? STATE_COPY[state]);
  const mark = spec?.mark ?? (cells.find((c) => c.state === state)?.mark || "loading");
  let body = ideal;
  if (spec) {
    const msg =
      spec.kind === "status" || spec.mark ? (
        <LivingMarkStatus mark={mark} text={spec.text} />
      ) : (
        <Notice kind={spec.kind}>
          <p>{spec.text}</p>
          <ActionLink action={spec.action} href={spec.href} />
        </Notice>
      );
    body = spec.keep ? (
      <>
        {msg}
        {ideal}
      </>
    ) : (
      <div className="page">{msg}</div>
    );
  }
  return (
    <div data-cell={`${id}.${state}`} data-mark={mark}>
      {body}
      <StateSwitch screen={id} cells={cells} active={state} />
    </div>
  );
}

export function Screen(props: { id: string; cells: Cell[]; param?: string }) {
  return (
    <Suspense fallback={null}>
      <Inner {...props} />
    </Suspense>
  );
}
