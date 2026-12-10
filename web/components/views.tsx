"use client";
// The ideal render of each screen, on fixture data. Non-ideal states are wrapped around these by Screen.
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { DISCLAIMER } from "@/lib/copy";
import {
  BRANCHES, CLAIMS, DRAFT, MN, NEW_RUN, RUNS, SOURCES, STANDARDS, THRESHOLDS, RUN_ID, claimById,
} from "@/lib/fixtures/prototype";
import { RESULTS_TEXT, TOP_TEXT, Tree } from "./Tree";
import { Fx, LivingMarkStatus, Notice, Section, SourceLink, StatusBadge } from "./ui";

export type ViewProps = { param?: string; extreme: boolean };

const LONG = "Extreme-content sample: a very long city name, Santa-Clarita-del-Valle-de-las-Montanas-Grandes, 123456789 rider-only miles, https://example.org/a-very-long-source-url/".repeat(2);
const Extreme = ({ on }: { on: boolean }) => (on ? <p className="long" data-testid="extreme">{LONG}</p> : null);

export function HomeView({ extreme }: ViewProps) {
  return (
    <div className="layout">
      <div className="lead">
        <h1>Safety argument for an illustrative robotaxi fleet</h1>
        <p className="what">A machine-readable safety case in GSN v3 with a CAE view. One branch is developed with evidence from public data. The others are deliberately undeveloped.</p>
        <div className="res">
          <p>
            {TOP_TEXT} <Fx />
          </p>
          <p>
            {RESULTS_TEXT} <Fx />
          </p>
        </div>
        <p className="illus">{DISCLAIMER}</p>
        <Link className="cta" href="/argument/">Open the argument</Link>
        <p className="runid">Published run {RUN_ID} <Fx /></p>
        <Extreme on={extreme} />
      </div>
      <section className="tree" aria-labelledby="t">
        <h2 id="t">Argument outline</h2>
        <p className="hint">Top claim, one strategy, four branches. Only one branch is developed.</p>
        <Tree rows defaultOpen />
        <p className="foot">
          Per million miles. Counts, miles and benchmarks are fixture (placeholder) values; no real source is cited.
        </p>
      </section>
    </div>
  );
}

function ViewSwitch({ current }: { current: "gsn" | "cae" }) {
  const claim = useSearchParams().get("claim");
  const q = claim ? `?claim=${encodeURIComponent(claim)}` : "";
  return (
    <nav className="switch" aria-label="Argument view">
      <Link scroll={false} href={`/argument/${q}`} aria-current={current === "gsn" ? "page" : undefined}>GSN view</Link>
      <Link scroll={false} href={`/argument/cae/${q}`} aria-current={current === "cae" ? "page" : undefined}>CAE view</Link>
    </nav>
  );
}

export function ArgumentView({ variant, extreme = false }: { variant: "gsn" | "cae"; extreme?: boolean }) {
  return (
    <div className="page">
      <h1>Argument</h1>
      <ViewSwitch current={variant} />
      <p className="legend">Undeveloped: deliberately not yet supported by sub-claims or evidence.</p>
      <section className="tree" aria-label={variant === "gsn" ? "GSN outline" : "CAE outline"}>
        <Tree variant={variant} />
      </section>
      <Extreme on={extreme} />
    </div>
  );
}

export function ClaimView({ param, extreme }: ViewProps) {
  const c = claimById(param ?? "") ?? CLAIMS[0];
  return (
    <div className="page">
      <p className="crumb"><Link href="/argument/">Argument</Link> / In-service operational / {c.city}</p>
      <h1>Claim {c.id}</h1>
      <p className="lede">{c.text} <StatusBadge status={c.status} /></p>
      <Section title="Acceptance criterion"><p>{c.criterion}</p></Section>
      <Section title="Evidence">
        <ul className="plain">
          {c.evidence.map((e) => (
            <li key={e.id}><SourceLink url={e.url}>{e.cite}</SourceLink> <span className="mute">{e.locator}</span></li>
          ))}
        </ul>
        <p className="mute">{c.city}: {c.events} events in {c.miles} rider-only miles <Fx /></p>
      </Section>
      <Section title="Results per benchmark spread">
        <div className="scroll" tabIndex={0} role="region" aria-label="Results table">
          <table aria-label="Results per benchmark spread">
            <thead><tr><th scope="col">Spread</th><th scope="col">Posterior median</th><th scope="col">Interval</th><th scope="col">P(RR &lt; 1)</th></tr></thead>
            <tbody>
              {c.results.map((r) => (
                <tr key={r.spread}><th scope="row">{r.spread}</th><td>{r.median} <Fx /></td><td>{r.interval}</td><td>{r.p}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
      <Section title="Defeaters">
        <ul className="plain">
          {c.defeaters.map((d) => (
            <li key={d.id}><span className="id">{d.id}</span> {d.text} <span className="mute">({d.state})</span></li>
          ))}
        </ul>
        <p><Link href="/confidence/#residual-g-inservice">Residual doubts for the in-service branch</Link></p>
      </Section>
      <Extreme on={extreme} />
      <Section title="Miles needed">
        <p>{c.milesNeeded ?? "No further miles are needed: this claim is supported."} {c.milesNeeded ? <Fx /> : null}</p>
      </Section>
    </div>
  );
}

export function ConfidenceView({ extreme }: ViewProps) {
  const unsupported = CLAIMS.filter((c) => c.status !== "supported");
  return (
    <div className="page">
      <h1>Confidence</h1>
      <Extreme on={extreme} />
      <Section title="Baconian confidence by branch">
        <ul className="plain">
          {MN.map((b) => (
            <li key={b.id}>{b.name}: <span>Baconian confidence {b.m}|{b.n}: {b.m} eliminated out of {b.n} identified defeaters</span> <Fx /></li>
          ))}
        </ul>
      </Section>
      <Section title="Defeater ledger">
        <div className="scroll" tabIndex={0} role="region" aria-label="Defeater ledger table">
          <table aria-label="Defeater ledger">
            <thead><tr><th scope="col">Defeater</th><th scope="col">Claim</th><th scope="col">Reason</th><th scope="col">State</th></tr></thead>
            <tbody>
              {CLAIMS.slice(0, 6).flatMap((c) => c.defeaters.map((d) => (
                <tr key={d.id}><th scope="row">{d.id}</th><td>{c.id}</td><td>{d.text}</td><td>{d.state}</td></tr>
              )))}
            </tbody>
          </table>
        </div>
      </Section>
      <Section title="Residual doubts">
        {BRANCHES.map((b) => (
          <div key={b.id} id={`residual-${b.id.toLowerCase()}`}>
            <h3>{b.name}</h3>
            {b.developed ? (
              <ul className="plain">{CLAIMS.flatMap((c) => c.defeaters.filter((d) => d.state === "residual").map((d) => <li key={d.id}><span className="id">{d.id}</span> {d.text}</li>)).slice(0, 4)}</ul>
            ) : <p className="mute">No open or residual defeaters on this branch.</p>}
          </div>
        ))}
      </Section>
      <Section title="Coverage"><p>Argument coverage 4 of 4 branches; ODD coverage 3 of 3 cities; defeater coverage 9 of 18. <Fx /></p></Section>
      <Section title="Miles needed">
        <ul className="plain">
          {unsupported.map((c) => <li key={c.id}><span className="id">{c.id}</span> {c.milesNeeded} <Fx /></li>)}
        </ul>
      </Section>
    </div>
  );
}

export function MethodologyView({ extreme }: ViewProps) {
  return (
    <div className="page">
      <h1>Methodology</h1>
      <Extreme on={extreme} />
      <Section title="Model specification"><p>A hierarchical Bayesian rate-ratio model per city and outcome. Events are Poisson in rider-only miles; the benchmark enters as a spread set.</p><pre className="code" tabIndex={0}>{"RR[c,o] = (events[c,o] / miles[c]) / benchmark[c,o]"}</pre></Section>
      <Section title="Priors"><p>Prior sd of mu and the half-normal scale of tau are set by the published run. <Fx /></p></Section>
      <Section title="Acceptance rule"><p>A claim is supported when P(RR &lt; 1) meets the threshold for every spread.</p></Section>
      <Section title="Benchmark spread set"><p>Low, central and high benchmark.</p></Section>
      <Section title="Sources"><ul className="plain">{SOURCES.map((s) => <li key={s.id}><SourceLink url={s.url}>{s.cite}</SourceLink></li>)}</ul></Section>
    </div>
  );
}

export function SourcesView({ extreme }: ViewProps) {
  return (
    <div className="page">
      <h1>Sources</h1>
      <p className="mute">Marked secondary: the standard is paywalled and was not read in full.</p>
      <ul className="plain srcs">
        {SOURCES.map((s) => (
          <li key={s.id}>
            <SourceLink url={s.url}>{s.cite}</SourceLink>{" "}
            <span className="mute">{s.locator || "Not given"}</span> {s.secondary ? <span className="tag">secondary</span> : null}
          </li>
        ))}
      </ul>
      <Extreme on={extreme} />
    </div>
  );
}

const REL = { addresses: "Addresses", partial: "Addresses in part", gap: "Gap" } as const;
const LVL = { p: "Primary text read", op: "Checked by the operator against a licensed copy", toc: "Table of contents only", secondary: "Secondary source: CMU summary" } as const;

export function StandardsView({ extreme }: ViewProps) {
  return (
    <div className="page">
      <h1>Standards</h1>
      <Extreme on={extreme} />
      <Notice>This is an illustrative trace of the argument to standard clauses. It is not a conformance assessment. Conformance assessment is out of scope.</Notice>
      {STANDARDS.map((s) => (
        <details key={s.name} open className="std">
          <summary><h2>{s.name}</h2></summary>
          {s.note ? <p className="mute">Clause numbers for {s.name}: {s.note}.</p> : null}
          <div className="scroll" tabIndex={0} role="region" aria-label={`${s.name} coverage`}>
            <table aria-label={`${s.name} coverage matrix`}>
              <thead><tr><th scope="col">Clause</th><th scope="col">Title</th><th scope="col">Elements</th><th scope="col">Relation</th><th scope="col">Verification</th></tr></thead>
              <tbody>
                {s.rows.map((r) => (
                  <tr key={r.clause}>
                    <th scope="row">{r.clause}</th><td>{r.title}</td>
                    <td>{r.addressed.length ? r.addressed.map((id) => <Link key={id} href={`/claims/${id}/`}>{id} </Link>) : "No element addresses this clause. It is a gap."}</td>
                    <td>{REL[r.relation]}</td><td>{LVL[r.level]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      ))}
    </div>
  );
}

export function OwnerPanelView({ extreme }: ViewProps) {
  const [threshold, setThreshold] = useState("0.95");
  const [started, setStarted] = useState(false);
  return (
    <div className="page two">
      <div>
        <h1>Control panel</h1>
        <form onSubmit={(e) => e.preventDefault()} className="form">
          <fieldset>
            <legend>Acceptance threshold</legend>
            {THRESHOLDS.map((t) => (
              <label key={t} className="opt"><input type="radio" name="threshold" value={t} checked={threshold === t} onChange={() => setThreshold(t)} /> {t}</label>
            ))}
          </fieldset>
          <fieldset>
            <legend>Benchmark spread set</legend>
            {["Low", "Central", "High"].map((s) => <label key={s} className="opt"><input type="checkbox" defaultChecked /> {s}</label>)}
          </fieldset>
          <label className="fld">Prior sd of mu<input defaultValue="1.0" readOnly /></label>
          <label className="fld">Half-normal scale of tau<input defaultValue="0.5" readOnly /></label>
          <label className="fld">Seed<input defaultValue="20260101" readOnly /></label>
          <button type="button" className="btn" onClick={() => setStarted(true)}>Start run</button>
        </form>
        {started ? (
          <p role="status">Run {NEW_RUN} started. <span className="mute">Threshold {threshold}.</span> <Link href={`/owner/runs/${NEW_RUN}/`}>Open run</Link></p>
        ) : null}
        <p><Link href="/owner/draft/">Draft</Link></p>
      </div>
      <Section title="Runs">
        <ul className="plain">{RUNS.map((r) => <li key={r}><Link href={`/owner/runs/${r}/`}>{r}</Link> <Fx /></li>)}</ul>
        <Extreme on={extreme} />
      </Section>
    </div>
  );
}

export function OwnerRunView({ param, extreme }: ViewProps) {
  const id = param ?? RUN_ID;
  const [published, setPublished] = useState(false);
  return (
    <div className="page">
      <h1>Run {id}</h1>
      <Extreme on={extreme} />
      <LivingMarkStatus mark="done" text="Run finished." />
      <p className="mute">Parameters: threshold 0.95, three spreads, seed 20260101. <Fx /></p>
      <Section title="Status in this run and in the published run">
        <div className="scroll" tabIndex={0} role="region" aria-label="Comparison table">
          <table aria-label="Status in this run and in the published run">
            <thead><tr><th scope="col">Claim</th><th scope="col">This run</th><th scope="col">Published run</th><th scope="col">Difference</th></tr></thead>
            <tbody>
              {CLAIMS.map((c) => (
                <tr key={c.id} className={c.status !== c.previousStatus ? "chg" : undefined}>
                  <th scope="row">{c.id}</th><td>{c.status}</td><td>{c.previousStatus}</td>
                  <td>{c.status !== c.previousStatus ? "Changed" : "Same"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
      {published ? (
        <LivingMarkStatus mark="done" text={`Published. Guests now see run ${id}.`} />
      ) : (
        <Notice>
          Publishing rebuilds the public site from the latest release and this run. Guests will see run {id}.{" "}
          <button type="button" className="btn" onClick={() => setPublished(true)}>Publish run</button>
        </Notice>
      )}
    </div>
  );
}

export function OwnerDraftView({ extreme }: ViewProps) {
  return (
    <div className="page">
      <h1>Draft against the latest release</h1>
      <Extreme on={extreme} />
      <Section title="Claims added, removed and changed">
        <ul className="plain">{DRAFT.claims.map((c) => <li key={c.id}><span className="id">{c.id}</span> {c.change}: {c.note}</li>)}</ul>
      </Section>
      <Section title="Defeaters opened and closed">
        <ul className="plain">{DRAFT.defeaters.map((d) => <li key={d.id}><span className="id">{d.id}</span> {d.change}</li>)}</ul>
      </Section>
      <Section title="Coverage change"><p>{DRAFT.coverage} <Fx /></p></Section>
      <p><Link href="/owner/">Back to control panel</Link></p>
    </div>
  );
}

export function AuthCallbackView() {
  return (
    <div className="page">
      <h1>Sign-in</h1>
      <LivingMarkStatus mark="done" text="Sign-in worked as the owner. Sending you on." />
      <p><Link className="btn" href="/owner/">Continue to the owner page</Link></p>
    </div>
  );
}

export const VIEWS: Record<string, (p: ViewProps) => ReactNode> = {
  home: HomeView,
  "argument-gsn": (p) => <ArgumentView variant="gsn" extreme={p.extreme} />,
  "argument-cae": (p) => <ArgumentView variant="cae" extreme={p.extreme} />,
  claim: ClaimView,
  confidence: ConfidenceView,
  methodology: MethodologyView,
  sources: SourcesView,
  standards: StandardsView,
  "owner-panel": OwnerPanelView,
  "owner-run": OwnerRunView,
  "owner-draft": OwnerDraftView,
  "auth-callback": AuthCallbackView,
};
