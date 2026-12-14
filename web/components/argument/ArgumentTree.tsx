"use client";
// The argument outline: plain nested <ul> in static HTML (ADR 0020), one component for the GSN and CAE views.
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { copy } from "@/copy";
import { CLAIM_PARAM, pickClaim, useSelectedClaim, withClaim } from "@/lib/selection";
import { ArgumentNode } from "./ArgumentNode";
import { claimStatusWord } from "./ClaimStatusBadge";
import { DisclosureToggle } from "./DisclosureToggle";
import { MnCount } from "./MnCount";
import { claimIds, isUndeveloped, rootId, statusOf, type ArgumentData, type View } from "./model";

type Ctx = { els: Map<string, ArgumentData["elements"][number]>; data: ArgumentData; view: View; selected: string | null; base: string };
type Props = { data: ArgumentData; view: View };

function Item({ id, ctx }: { id: string; ctx: Ctx }) {
  const el = ctx.els.get(id)!;
  const [open, setOpen] = useState(true);
  const support = el.supportedBy ?? [];
  const context = el.inContextOf ?? [];
  const kids = support.length + context.length > 0;
  const claim = el.type === "claim";
  return (
    <li>
      <ArgumentNode
        el={el}
        view={ctx.view}
        status={claim ? statusOf(el, ctx.data.claims, ctx.data.meta.run_id) : undefined}
        undeveloped={isUndeveloped(el, ctx.data.claims)}
        href={claim ? withClaim(ctx.base, id) : undefined}
        selected={ctx.selected === id}
        toggle={kids ? <DisclosureToggle open={open} onToggle={() => setOpen(!open)} controls={`sub-${id}`} label={`${copy["argview.supports"].text} ${id}`} /> : null}
      />
      {ctx.data.branches?.[id] ? <p className="mn-line"><MnCount m={ctx.data.branches[id].m} n={ctx.data.branches[id].n} /></p> : null}
      {kids ? (
        <div id={`sub-${id}`} hidden={!open}>
          {context.length ? <ul aria-label={copy["argview.incontext"].text}>{context.map((c) => <Item key={c} id={c} ctx={ctx} />)}</ul> : null}
          {support.length ? <ul>{support.map((c) => <Item key={c} id={c} ctx={ctx} />)}</ul> : null}
        </div>
      ) : null}
    </li>
  );
}

function TreeView({ data, view, selected, base, said }: Props & { selected: string | null; base: string; said: string }) {
  const ctx: Ctx = { els: new Map(data.elements.map((e) => [e.id, e])), data, view, selected, base };
  return (
    <section className="tree" aria-label={copy[`argview.outline.${view}`].text}>
      <p role="status" aria-live="polite" className="vh">{said}</p>
      <ul>
        <Item id={rootId(data.elements)} ctx={ctx} />
      </ul>
    </section>
  );
}

// Reads ?claim= (a client-only value), so it sits in a Suspense boundary whose fallback is the same tree without a selection:
// the static HTML is the whole outline, and the selection is applied once the page hydrates.
function Selected({ data, view, base }: Props & { base: string }) {
  const selected = useSelectedClaim(claimIds(data.elements));
  const [said, setSaid] = useState("");
  const announced = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    document.querySelector(".tree a[aria-current=true]")?.scrollIntoView({ block: "nearest" }); // instant, no animation
    // the first pass runs before the claim in the URL has reached this component (it hydrates as "nothing selected"): read it directly
    const arriving = announced.current === undefined;
    const id = arriving ? pickClaim(new URLSearchParams(location.search).get(CLAIM_PARAM), claimIds(data.elements)) : selected;
    if (!arriving && id === announced.current) return; // the same claim again, once the selection has caught up
    announced.current = id;
    const el = data.elements.find((e) => e.id === id);
    const claim = el ? `${el.id}, ${claimStatusWord(statusOf(el, data.claims, data.meta.run_id))}` : "";
    // arriving says which view this is (the switch is a navigation); a later selection says only the claim
    setSaid(arriving ? [copy[`argument.switch.${view}`].text, claim].filter(Boolean).join(". ") : claim);
  }, [selected, data, view]);
  return <TreeView data={data} view={view} selected={selected} base={base} said={said} />;
}

export function ArgumentTree(props: Props) {
  const base = usePathname();
  return (
    <Suspense fallback={<TreeView {...props} selected={null} base={base} said="" />}>
      <Selected {...props} base={base} />
    </Suspense>
  );
}
