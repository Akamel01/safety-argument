import type { ReactNode } from "react";
import { ClaimStatusBadge, claimStatusWord } from "@/components/argument/ClaimStatusBadge";
import { DefeaterStatusChip } from "@/components/argument/DefeaterStatusChip";
import { SourceLink } from "@/components/argument/SourceLink";
import { fmt } from "@/components/data/format";
import { ResultsTable, resultRows } from "@/components/data/ResultsTable";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Link } from "@/components/ui/Link";
import { copy } from "@/copy";
import { fill } from "@/lib/fill";
import "./claim.css";
import type { ClaimModel, Input, Item, Miles } from "./model";

const Section = ({ id, title, children }: { id: string; title: string; children: ReactNode }) => (
  <section data-section={id}>
    <h2>{title}</h2>
    {children}
  </section>
);
const Items = ({ items }: { items: Item[] }) => (
  <ul>
    {items.map((i) => (
      <li key={i.id}>
        <span className="id">{i.id}</span> {i.text}
      </li>
    ))}
  </ul>
);
const unavailable = <p>{copy["data.unavailable"].text}</p>;

const FORMAT = { events: fmt.int, miles: fmt.miles, benchmark: fmt.ratio, observed: fmt.ratio } as const;
const TERM = { events: "data.col.events", miles: "data.col.miles", benchmark: "data.col.benchmark", observed: "data.col.observed" } as const;

// A number with where it came from: a source link, or the run that computed it. The snapshot has one or the other.
function InputRow({ input }: { input: Input }) {
  return (
    <li data-input={input.key}>
      <span className="term">{copy[TERM[input.key]].text}</span> <span className="num">{FORMAT[input.key](input.value)}</span>
      <br />
      {input.source ? <SourceLink {...input.source} /> : input.runId ? fill(copy["claim.input.run"].text, { run_id: input.runId }) : null}
    </li>
  );
}

function MilesLine({ m }: { m: Miles }) {
  switch (m.kind) {
    case "needed":
      return (
        <p>
          {fill(copy["claim.milesneeded.value"].text, { miles: fmt.miles(m.value) })}
          {m.source ? <> <SourceLink {...m.source} /></> : m.runId ? <> {fill(copy["claim.input.run"].text, { run_id: m.runId })}</> : null}
        </p>
      );
    case "rate":
      return <p>{copy["claim.milesneeded.notattainable.rate"].text}</p>;
    case "spread":
      return <p>{copy["claim.milesneeded.notattainable.spread"].text}</p>;
    case "note":
      return (
        <p>
          {copy["claim.milesneeded.note"].text}
          {m.runId ? <> {fill(copy["claim.input.run"].text, { run_id: m.runId })}</> : null}
        </p>
      );
    case "defeater":
      return <p>{copy["claim.milesneeded.defeater"].text}</p>;
    case "supported":
      return <p>{copy["argview.panel.nomiles"].text}</p>;
    default:
      return unavailable;
  }
}

export function ClaimPage({ model: m }: { model: ClaimModel }) {
  const defeaters = (
    <Section id="defeaters" title={copy["claim.section.defeaters"].text}>
      {m.defeaters.length ? (
        <ul>
          {m.defeaters.map((d) => (
            <li key={d.id}>
              <span className="id">{d.id}</span> <DefeaterStatusChip status={d.status} /> {d.reason}
            </li>
          ))}
        </ul>
      ) : (
        <p>{copy["claim.empty.defeaters"].text}</p>
      )}
    </Section>
  );
  const around = ([["context", copy["argview.panel.context"].text, m.context], ["assumption", copy["argview.panel.assumptions"].text, m.assumptions], ["justification", copy["argview.panel.justifications"].text, m.justifications]] as const).map(([id, title, items]) =>
    items.length ? (
      <Section key={id} id={id} title={title}>
        <Items items={items} />
      </Section>
    ) : null,
  );
  return (
    <div className="page wide claim-page">
      <div className="claim-main">
        <h1>
          {copy["claim.title"].text.replace("{claim_id}", m.id)} <span className="claim-text">{m.text}</span>
        </h1>
        <p className="claim-links">
          <ClaimStatusBadge status={m.status} /> <Link href={`/argument/?claim=${m.id}`}>{copy["claim.link.outline"].text}</Link>
          {m.branch ? <> <Link href={`/confidence/#${m.branch}`}>{copy["claim.link.branch"].text}</Link></> : null}
        </p>
        {m.undeveloped ? (
          <>
            <EmptyState text={copy["claim.undeveloped"].text} action={<Button href="/argument/">{copy["claim.undeveloped"].action}</Button>} />
            {defeaters}
            {around}
          </>
        ) : (
          <>
            {m.supports.length ? (
              <Section id="supports" title={`${copy["argview.supports"].text} ${m.id}`}>
                <ul>
                  {m.supports.map((k) => (
                    <li key={k.id}>
                      <Link href={`/claims/${k.id}/`}>{k.id}</Link> <ClaimStatusBadge status={k.status} /> {k.text}
                    </li>
                  ))}
                </ul>
              </Section>
            ) : null}
            {m.hasLeaf ? (
              <Section id="criterion" title={copy["claim.section.criterion"].text}>
                {m.threshold === undefined ? unavailable : <p>{fill(copy["argview.panel.criterion"].text, { threshold: fmt.prob(m.threshold) })}</p>}
              </Section>
            ) : null}
            {m.hasLeaf || m.evidence.length ? (
              <Section id="evidence" title={copy["claim.section.evidence"].text}>
                {m.evidence.length || m.sources.length ? (
                  <>
                    <Items items={m.evidence} />
                    <ul>
                      {m.sources.map((s) => (
                        <li key={`${s.url}${s.locator}`}>
                          <SourceLink {...s} />
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p>{fill(copy["claim.empty.evidence"].text, { status_word: claimStatusWord(m.status).toLowerCase() })}</p>
                )}
              </Section>
            ) : null}
            {m.hasLeaf ? (
              <>
                <Section id="inputs" title={copy["claim.section.inputs"].text}>
                  <ul className="inputs">{m.inputs.map((i) => <InputRow key={i.key} input={i} />)}</ul>
                  <p className="mute">{copy["home.outline.unit"].text}</p>
                </Section>
                <Section id="results" title={copy["claim.section.results"].text}>
                  <ResultsTable rows={m.results ? resultRows(m.results, m.spreadStatus) : []} />
                </Section>
              </>
            ) : null}
            {defeaters}
            {m.hasLeaf && m.miles.length ? (
              <Section id="milesneeded" title={copy["claim.section.milesneeded"].text}>
                {m.miles.map((x, i) => <MilesLine key={i} m={x} />)}
              </Section>
            ) : null}
            {around}
          </>
        )}
      </div>
      {m.branchClaims.length ? (
        <nav className="claim-outline" aria-labelledby="claim-outline-title">
          <h2 id="claim-outline-title">{copy["claim.outline.title"].text}</h2>
          <ul>
            {m.branchClaims.map((k) => (
              <li key={k.id} aria-current={k.id === m.id ? "page" : undefined} className={k.id === m.id ? "here" : undefined}>
                <Link href={`/claims/${k.id}/`}>{k.id}</Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}
