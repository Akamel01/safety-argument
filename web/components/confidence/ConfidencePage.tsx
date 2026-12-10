import { DefeaterStatusChip } from "@/components/argument/DefeaterStatusChip";
import { MnCount } from "@/components/argument/MnCount";
import { CoverageMatrix } from "@/components/data/CoverageMatrix";
import { DefeaterLedger } from "@/components/data/DefeaterLedger";
import { fmt } from "@/components/data/format";
import { Link } from "@/components/ui/Link";
import { Notice } from "@/components/ui/Notice";
import { copy } from "@/copy";
import { fill } from "@/lib/fill";
import { withClaim } from "@/lib/selection";
import "./confidence.css";
import type { BranchCard, ConfidenceModel, MilesRow } from "./model";

const slug = (id: string) => id.toLowerCase();
const LEDGER_LIMIT = 20;

function milesText(r: MilesRow): string {
  switch (r.kind) {
    case "value":
      return fill(copy["claim.milesneeded.value"].text, { miles: fmt.int(r.miles ?? 0) });
    case "rate":
      return copy["claim.milesneeded.notattainable.rate"].text;
    case "spread":
      return copy["claim.milesneeded.notattainable.spread"].text;
    case "supported":
      return copy["argview.panel.nomiles"].text;
    default:
      return copy["data.unavailable"].text;
  }
}

function Branch({ b }: { b: BranchCard }) {
  return (
    <li id={`branch-${slug(b.id)}`} className="card card-plain conf-branch" data-branch={b.id}>
      <h3>{b.id}</h3>
      <p className="conf-text">{b.text}</p>
      <div data-testid="branch-mn" className="conf-mn">
        <MnCount m={b.m} n={b.n} />
      </div>
      {b.n === 0 ? (
        <p className="mute">
          {copy["confidence.mn.none"].text} <Link href="/argument/">{copy["confidence.mn.none"].action}</Link>
        </p>
      ) : null}
      <h4 id={`residual-${slug(b.id)}`}>{copy["confidence.residual.title"].text}</h4>
      <div data-testid="branch-residual-doubts">
        {b.doubts.length === 0 ? (
          <p className="mute">{copy["confidence.residual.none"].text}</p>
        ) : (
          <ul className="conf-doubts">
            {b.doubts.map((d) => (
              <li key={d.id}>
                <span className="uid">{d.id}</span> <DefeaterStatusChip status={d.status} />
                <p>{d.reason}</p>
                <p className="mute">
                  {copy["data.col.target"].text}: {d.targetIsClaim ? <Link href={withClaim("/argument/", d.target)}>{d.target}</Link> : <span className="uid">{d.target}</span>}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}

// How confident, and what would change your mind: counts and a list of doubts, never a score. Everything comes from the snapshot's branches, ledger, coverage and ODD sections.
// `filter` presets the ledger filters (a value that is not an option is ignored by the ledger).
export function ConfidencePage({ model, filter }: { model: ConfidenceModel; filter?: { branch?: string; status?: string } }) {
  return (
    <div className="page wide conf">
      <h1>{copy["confidence.title"].text}</h1>
      <div className="conf-grid">
        <nav className="conf-rail" aria-label={copy["confidence.branches.title"].text}>
          <ul>
            {model.branches.map((b) => (
              <li key={b.id}>
                <a className="lnk" href={`#branch-${slug(b.id)}`}>{b.id}</a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="conf-main">
          <section aria-labelledby="conf-branches">
            <h2 id="conf-branches">{copy["confidence.branches.title"].text}</h2>
            <ul className="conf-cards">
              {model.branches.map((b) => (
                <Branch key={b.id} b={b} />
              ))}
            </ul>
          </section>
          <section aria-labelledby="conf-miles">
            <h2 id="conf-miles">{copy["claim.section.milesneeded"].text}</h2>
            {model.miles.length === 0 ? (
              <Notice variant="caution">{copy["data.unavailable"].text}</Notice>
            ) : (
              <ul className="conf-miles">
                {model.miles.map((r) => (
                  <li key={r.id} data-testid="claim-miles-needed">
                    <Link href={`/claims/${r.id}/`}>{r.id}</Link>
                    <p>{milesText(r)}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section aria-labelledby="conf-coverage">
            <h2 id="conf-coverage">{copy["confidence.coverage.title"].text}</h2>
            <CoverageMatrix argument={model.coverage.argument} branches={model.coverage.branches} odd={model.coverage.odd} />
          </section>
          <div className="conf-ledger">
            <h2>{copy["confidence.ledger.title"].text}</h2>
            <DefeaterLedger rows={model.ledger} branches={model.ledgerBranches} limit={LEDGER_LIMIT} initialBranch={filter?.branch} initialStatus={filter?.status} />
          </div>
        </div>
      </div>
    </div>
  );
}
