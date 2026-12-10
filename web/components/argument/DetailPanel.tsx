"use client";
import { Suspense, type ReactNode } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { Link } from "@/components/ui/Link";
import { copy } from "@/copy";
import { fmt } from "@/components/data/format";
import { fill } from "@/lib/fill";
import { PANEL_HEADING_ID, useSelectedClaim } from "@/lib/selection";
import { ClaimStatusBadge } from "./ClaimStatusBadge";
import { DefeaterStatusChip } from "./DefeaterStatusChip";
import { SourceLink } from "./SourceLink";
import { claimIds, statusOf, type ArgumentData } from "./model";

const Section = ({ id, title, children }: { id: string; title: string; children: ReactNode }) => (
  <section data-section={id}>
    <h3>{title}</h3>
    {children}
  </section>
);

// Sections in order: criterion, evidence, results, defeaters, miles needed, context, assumptions, justifications.
function PanelView({ data, selected }: { data: ArgumentData; selected: string | null }) {
  const els = new Map(data.elements.map((e) => [e.id, e]));
  const el = selected ? els.get(selected) : undefined;
  const claim = el ? data.claims[el.id] : undefined;
  const status = el ? statusOf(el, data.claims, data.elements) : undefined;
  const around = (type: string) => (el?.inContextOf ?? []).map((i) => els.get(i)!).filter((e) => e.type === type);
  const leaf = claim?.leaf;
  const defeaters = data.ledger.filter((d) => d.target === el?.id);
  const miles = leaf?.miles_needed
    ? fill(copy["claim.milesneeded.value"].text, { miles: fmt.int(leaf.miles_needed.value) })
    : leaf?.not_attainable
      ? copy[leaf.not_attainable === "not attainable at the current rate" ? "claim.milesneeded.notattainable.rate" : "claim.milesneeded.notattainable.spread"].text
      : copy["argview.panel.nomiles"].text;
  return (
    <section className="panel" data-panel aria-labelledby={PANEL_HEADING_ID}>
      <h2 id={PANEL_HEADING_ID} tabIndex={-1}>
        {el ? <><span className="id">{el.id}</span> {el.text}</> : copy["argview.panel.title"].text}
      </h2>
      {!el || !status ? (
        <EmptyState text={copy["argument.empty.selection"].text} action={null} />
      ) : (
        <>
          <p>
            <ClaimStatusBadge status={status} /> <Link href={`/claims/${el.id}/`}>{copy["argview.panel.claimpage"].text}</Link>
          </p>
          {el.undeveloped ? (
            <p>{copy["claim.undeveloped"].text}</p>
          ) : (
            <>
              <Section id="criterion" title={copy["claim.section.criterion"].text}>
                <p>{fill(copy["argview.panel.criterion"].text, { threshold: fmt.prob(data.meta.params.threshold ?? 0) })}</p>
              </Section>
              <Section id="evidence" title={copy["claim.section.evidence"].text}>
                <ul>
                  {(claim?.evidence ?? []).map((i) => {
                    const e = els.get(i)!;
                    const s = data.meta.sources?.find((x) => x.cite === e.text);
                    return <li key={i}>{s ? <SourceLink cite={s.cite} locator={s.locator} url={s.url} secondary={s.secondary} /> : e.text}</li>;
                  })}
                </ul>
              </Section>
              <Section id="results" title={copy["claim.section.results"].text}>
                {leaf?.results ? (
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
              <Section id="miles" title={copy["claim.section.milesneeded"].text}>
                <p>{miles}</p>
              </Section>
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
