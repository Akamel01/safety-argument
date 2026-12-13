"use client";
import { Suspense, type ReactNode } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { Link } from "@/components/ui/Link";
import { copy } from "@/copy";
import { fmt } from "@/components/data/format";
import { fill } from "@/lib/fill";
import { PANEL_HEADING_ID, useSelectedClaim } from "@/lib/selection";
import type { Element } from "@/lib/snapshot.types";
import { ClaimStatusBadge } from "./ClaimStatusBadge";
import { DefeaterStatusChip } from "./DefeaterStatusChip";
import { SourceLink } from "./SourceLink";
import { claimIds, isUndeveloped, statusOf, type ArgumentData } from "./model";

const Section = ({ id, title, children }: { id: string; title: string; children: ReactNode }) => (
  <section data-section={id}>
    <h3>{title}</h3>
    {children}
  </section>
);

// claims one step down, looking through strategies
const claimsBelow = (el: Element, els: Map<string, Element>): Element[] =>
  (el.supportedBy ?? []).map((i) => els.get(i)!).flatMap((k) => (k.type === "strategy" ? claimsBelow(k, els) : [k])).filter((k) => k.type === "claim");

// Sections in order: supporting claims, criterion, evidence, results, defeaters, miles needed, context, assumptions, justifications.
// Criterion, evidence, results and miles belong to a leaf claim (claims[id].leaf). Every value comes from the snapshot;
// a value it lacks reads "Not available in this run", never a default.
function PanelView({ data, selected }: { data: ArgumentData; selected: string | null }) {
  const els = new Map(data.elements.map((e) => [e.id, e]));
  const el = selected ? els.get(selected) : undefined;
  const claim = el ? data.claims[el.id] : undefined;
  const status = el ? statusOf(el, data.claims, data.meta.run_id) : undefined;
  const around = (type: string) => (el?.inContextOf ?? []).map((i) => els.get(i)!).filter((e) => e.type === type);
  const leaf = claim?.leaf;
  const unavailable = <p>{copy["data.unavailable"].text}</p>;
  const defeaters = data.ledger.filter((d) => d.target === el?.id);
  const below = el ? claimsBelow(el, els) : [];
  const threshold = data.meta.params.threshold;
  // the sources of the leaf's three inputs, once each
  const sources = leaf
    ? [leaf.events, leaf.miles, leaf.benchmark].flatMap((v) => ("source" in v ? [v.source] : [])).filter((s, i, all) => all.findIndex((t) => t.url === s.url && t.locator === s.locator) === i)
    : [];
  const miles = leaf?.miles_needed ? (
    <p>{fill(copy["claim.milesneeded.value"].text, { miles: fmt.int(leaf.miles_needed.value) })}</p>
  ) : leaf?.not_attainable ? (
    <p>{copy[leaf.not_attainable === "not attainable at the current rate" ? "claim.milesneeded.notattainable.rate" : "claim.milesneeded.notattainable.spread"].text}</p>
  ) : claim?.status === "supported" ? (
    <p>{copy["argview.panel.nomiles"].text}</p>
  ) : (
    unavailable
  );
  const back = () => document.querySelector<HTMLElement>(".tree a[aria-current=true]")?.focus();
  return (
    <section
      className="panel"
      data-panel
      aria-labelledby={PANEL_HEADING_ID}
      onKeyDown={(e) => {
        if (e.key === "Escape" && el) back();
      }}
    >
      <h2 id={PANEL_HEADING_ID} tabIndex={-1}>
        {el ? <><span className="id">{el.id}</span> {el.text}</> : copy["argview.panel.title"].text}
      </h2>
      {!el || !status ? (
        <EmptyState text={copy["argument.empty.selection"].text} action={null} />
      ) : (
        <>
          <p>
            <ClaimStatusBadge status={status} /> <Link href={`/claims/${el.id}/`}>{copy["argview.panel.claimpage"].text}</Link>{" "}
            <button type="button" className="more" onClick={back}>{copy["argview.back"].text}</button>
          </p>
          {isUndeveloped(el, data.claims) ? (
            <p>{copy["claim.undeveloped"].text}</p>
          ) : (
            <>
              {below.length ? (
                <Section id="supports" title={`${copy["argview.supports"].text} ${el.id}`}>
                  <ul>{below.map((k) => <li key={k.id}><span className="id">{k.id}</span> {k.text}</li>)}</ul>
                </Section>
              ) : null}
              {leaf ? (
                <>
                  <Section id="criterion" title={copy["claim.section.criterion"].text}>
                    {threshold === undefined ? unavailable : <p>{fill(copy["argview.panel.criterion"].text, { threshold: fmt.prob(threshold) })}</p>}
                  </Section>
                  <Section id="evidence" title={copy["claim.section.evidence"].text}>
                    <ul>
                      {sources.map((s) => (
                        <li key={`${s.url}${s.locator}`}><SourceLink cite={s.cite} locator={s.locator} url={s.url} /></li>
                      ))}
                    </ul>
                  </Section>
                  <Section id="results" title={copy["claim.section.results"].text}>
                    {leaf.results ? (
                      <div className="scroll" role="region" tabIndex={0} aria-label={copy["claim.section.results"].text}>
                        <table>
                          <thead>
                            <tr><th scope="col">{copy["data.col.spread"].text}</th><th scope="col">{copy["data.col.median"].text}</th><th scope="col">{copy["data.col.interval"].text}</th><th scope="col">{copy["data.col.prob"].text}</th></tr>
                          </thead>
                          <tbody>
                            {Object.entries(leaf.results).map(([spread, r]) => (
                              <tr key={spread}>
                                <th scope="row">{fmt.spread(Number(spread))}</th>
                                <td>{fmt.ratio(r.median)}</td>
                                <td>{fmt.interval(r.interval)}</td>
                                <td>{fmt.prob(r.p_lt1)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <p>{copy["claim.partial"].text}</p>
                    )}
                  </Section>
                </>
              ) : null}
              <Section id="defeaters" title={copy["claim.section.defeaters"].text}>
                {defeaters.length ? (
                  <ul>
                    {defeaters.map((d) => (
                      <li key={d.id}><span className="id">{d.id}</span> <DefeaterStatusChip status={d.status} /> {d.reason}</li>
                    ))}
                  </ul>
                ) : (
                  <p>{copy["claim.empty.defeaters"].text}</p>
                )}
              </Section>
              {leaf ? <Section id="miles" title={copy["claim.section.milesneeded"].text}>{miles}</Section> : null}
              {([["context", copy["argview.panel.context"].text], ["assumption", copy["argview.panel.assumptions"].text], ["justification", copy["argview.panel.justifications"].text]] as const).map(([type, title]) => {
                const items = around(type);
                return items.length ? (
                  <Section key={type} id={type} title={title}>
                    <ul>{items.map((e) => <li key={e.id}><span className="id">{e.id}</span> {e.text}</li>)}</ul>
                  </Section>
                ) : null;
              })}
            </>
          )}
        </>
      )}
    </section>
  );
}

function Selected({ data }: { data: ArgumentData }) {
  return <PanelView data={data} selected={useSelectedClaim(claimIds(data.elements))} />;
}

// ?claim= is client-only: the static HTML is the "no claim selected" prompt, filled on hydration
export function DetailPanel({ data }: { data: ArgumentData }) {
  return (
    <Suspense fallback={<PanelView data={data} selected={null} />}>
      <Selected data={data} />
    </Suspense>
  );
}

// Below 1024 the panel sits under the tree: a link to it, shown once a claim is selected (CSS hides it where the panel is beside the tree).
function Jump({ data }: { data: ArgumentData }) {
  return useSelectedClaim(claimIds(data.elements)) ? <a className="jump" href={`#${PANEL_HEADING_ID}`}>{copy["argview.jump"].text}</a> : null;
}
export const PanelJump = (props: { data: ArgumentData }) => (
  <Suspense fallback={null}>
    <Jump {...props} />
  </Suspense>
);
