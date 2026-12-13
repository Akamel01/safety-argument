import type { ReactNode } from "react";
import { SourceLink } from "@/components/argument/SourceLink";
import { Link } from "@/components/ui/Link";
import { Notice } from "@/components/ui/Notice";
import { copy } from "@/copy";
import { fill } from "@/lib/fill";
import { Formula } from "./Formula";
import "./info.css";
import type { DiagVars, MethodologyModel } from "./model";
import { Toc } from "./Toc";

const SECTIONS = ["model", "data", "priors", "rule", "spreads", "miles", "repro", "sources"] as const;
type Id = (typeof SECTIONS)[number];
const DIAG_KEYS = ["chains", "tune", "draws", "target_accept", "retry_target_accept", "seed", "rhat_max", "ess_bulk_min", "ess_tail_min", "divergences_max"] as const satisfies readonly (keyof DiagVars)[];
const heading = (id: Id) => copy[`methodology.section.${id}` as const].text;

// The heading takes focus when the contents list jumps to it (tabIndex -1: focusable by fragment or script, not in the tab order).
function Sec({ id, children }: { id: Id; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`h-${id}`} className="isec">
      <h2 id={`h-${id}`} tabIndex={-1}>
        {heading(id)}
      </h2>
      {children}
    </section>
  );
}

const NoParams = () => <p className="mute">{copy["methodology.noparams"].text}</p>;

// Prose and formulas from microcopy; the numbers are the snapshot's run parameters. Pure: no hooks, so a plain build prerenders all of it.
export function MethodologyPage({ model }: { model: MethodologyModel }) {
  return (
    <div className="page info">
      <div className="info-head">
        <h1>{copy["methodology.title"].text}</h1>
        <p className="illus">{copy["common.disclaimer"].text}</p>
        {model.hasParams ? null : <Notice>{copy["state.methodology.partial"].text}</Notice>}
      </div>
      <Toc label={copy["methodology.contents"].text} items={SECTIONS.map((id) => ({ id, name: heading(id) }))} />
      <div className="prose">
        <Sec id="model">
          <p>{copy["methodology.model.intro"].text}</p>
          <Formula prefix="methodology.model.formula" lines={7} />
          <p>{fill(copy["methodology.model.sampler"].text, Object.fromEntries(DIAG_KEYS.map((k) => [k, model.diag[k] ?? copy["methodology.diag.na"].text])))}</p>
          {model.fits.length ? (
            <>
              <p>{copy["methodology.diag.fits.intro"].text}</p>
              <table className="stable fits">
                <caption>{copy["methodology.diag.fits.caption"].text}</caption>
                <thead>
                  <tr>
                    {(["fit", "rhat", "bulk", "tail", "div", "retried"] as const).map((c) => (
                      <th key={c} scope="col">
                        {copy[`methodology.diag.col.${c}` as const].text}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {model.fits.map((f) => (
                    <tr key={f.key}>
                      <th scope="row">{f.key}</th>
                      <td className="num">{f.rhat}</td>
                      <td className="num">{f.bulk}</td>
                      <td className="num">{f.tail}</td>
                      <td className="num">{f.divergences}</td>
                      <td>{copy[f.retried ? "methodology.diag.yes" : "methodology.diag.no"].text}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : (
            <p className="mute">{copy["methodology.diag.fits.none"].text}</p>
          )}
        </Sec>
        <Sec id="data">
          <p>{copy["methodology.data.body"].text}</p>
        </Sec>
        <Sec id="priors">
          {model.muSd !== undefined && model.tauScale !== undefined ? (
            <>
              <p>{copy["methodology.priors.intro"].text}</p>
              <ul className="plain">
                <li>{fill(copy["methodology.priors.mu"].text, { mu_sd: model.muSd })}</li>
                <li>{fill(copy["methodology.priors.tau"].text, { tau_scale: model.tauScale })}</li>
                {model.seed !== undefined ? <li>{fill(copy["methodology.priors.seed"].text, { seed: model.seed })}</li> : null}
              </ul>
            </>
          ) : (
            <NoParams />
          )}
        </Sec>
        <Sec id="rule">
          <p>{copy["methodology.rule.body"].text}</p>
          <Formula prefix="methodology.rule.formula" lines={3} />
          {model.threshold !== undefined ? <p>{fill(copy["methodology.rule.threshold"].text, { threshold: model.threshold })}</p> : <NoParams />}
          <p>{copy["methodology.rule.close"].text}</p>
          <p>{copy["methodology.rule.parents"].text}</p>
        </Sec>
        <Sec id="spreads">
          <p>{copy["methodology.spreads.intro"].text}</p>
          {model.spreads.length ? (
            <table className="stable spreads">
              <caption>{copy["methodology.spreads.caption"].text}</caption>
              <thead>
                <tr>
                  <th scope="col">{copy["data.col.spread"].text}</th>
                </tr>
              </thead>
              <tbody>
                {model.spreads.map((s) => (
                  <tr key={s}>
                    <td className="num">{s}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <NoParams />
          )}
        </Sec>
        <Sec id="miles">
          <p>{copy["methodology.miles.intro"].text}</p>
          <Formula prefix="methodology.miles.formula" lines={6} />
          <p>{copy["methodology.miles.order"].text}</p>
          <p>{copy["methodology.miles.zero"].text}</p>
          <p>{copy["methodology.miles.approx"].text}</p>
          <p>{copy["methodology.miles.note"].text}</p>
        </Sec>
        <Sec id="repro">
          <p>{copy["methodology.repro.body"].text}</p>
        </Sec>
        <Sec id="sources">
          <p>{copy["methodology.sources.intro"].text}</p>
          {model.sources.length ? (
            <ul className="plain srcs">
              {model.sources.map((s, i) => (
                <li key={i}>
                  <SourceLink cite={s.cite} locator={s.locator} url={s.url} secondary={s.secondary} />
                </li>
              ))}
            </ul>
          ) : null}
          <p>
            <Link href="/sources/">{copy["methodology.sources.all"].text}</Link>
          </p>
        </Sec>
      </div>
    </div>
  );
}
