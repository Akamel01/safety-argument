"use client";
// The argument outline: plain nested <ul>, CSS connectors, one component for the GSN and CAE views (ADR 0020).
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { BRANCHES, CITIES, CLAIMS, COUNTS, OUTCOMES } from "@/lib/fixtures/prototype";
import { Fx, StatusBadge } from "./ui";

type Variant = "gsn" | "cae";

function Node({ type, children, status, cls = "", id, selected }: { type: string; children: React.ReactNode; status?: Parameters<typeof StatusBadge>[0]["status"]; cls?: string; id?: string; selected?: boolean }) {
  return (
    <div className={`node ${cls}`} data-claim-id={id} aria-current={selected ? "true" : undefined}>
      <span className="t">{type}</span>
      <span className="tx">{children}</span>
      {status ? <StatusBadge status={status} /> : null}
    </div>
  );
}

function ClaimNodes({ city, selected }: { city: (typeof CITIES)[number]; selected: string | null }) {
  return (
    <ul>
      {CLAIMS.filter((c) => c.id.startsWith(`G-${city.id}-`)).map((c) => (
        <li key={c.id}>
          <div className="node" data-claim-id={c.id} aria-current={selected === c.id ? "true" : undefined}>
            <span className="t">Claim</span>
            <Link className="tx" href={`/claims/${c.id}/`}>
              <span className="id">{c.id}</span> {c.outcome}
            </Link>
            <StatusBadge status={c.status} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function Cards() {
  return (
    <ul className="cards">
      {CITIES.map((city) => (
        <li key={city.id}>
          <section className="cc" aria-labelledby={`c-${city.id}`}>
            <h3 id={`c-${city.id}`}>
              {city.name}
              <span>
                {city.miles} rider-only miles <Fx />
              </span>
            </h3>
            <ul>
              {OUTCOMES.map((o) => {
                const c = CLAIMS.find((x) => x.id === `G-${city.id}-${o.id}`)!;
                return (
                  <li key={o.id}>
                    <span className="o">
                      <Link href={`/claims/${c.id}/`}>{o.name}</Link>
                    </span>
                    <span className="v">{c.events}<i>Events</i></span>
                    <span className="v">{c.observed}<i>Observed</i></span>
                    <span className="v">{c.benchmark}<i>{o.benchmark}</i></span>
                    <span className="s"><StatusBadge status={c.status} /></span>
                  </li>
                );
              })}
            </ul>
          </section>
        </li>
      ))}
    </ul>
  );
}

export function Tree({ variant = "gsn", rows = false, defaultOpen = false }: { variant?: Variant; rows?: boolean; defaultOpen?: boolean }) {
  const selected = useSearchParams().get("claim");
  const known = selected && CLAIMS.some((c) => c.id === selected) ? selected : null; // unknown ?claim= is ignored
  const [open, setOpen] = useState(defaultOpen || variant === "cae" || known !== null);
  useEffect(() => {
    // CAE only: keep the selected claim in view after the switch. The GSN page stays at the top so the ViewSwitch is reachable.
    if (variant === "cae") document.querySelector("[data-claim-id][aria-current=true]")?.scrollIntoView({ block: "center" }); // instant, no animation
  }, [variant]);
  const strategy = variant === "gsn" ? "Strategy" : "Argument";
  return (
    <ul>
      <li>
        <Node type="Top claim" id="G-top" status="unsupported" cls="g0">
          The fleet is acceptably safe in its operational design domain
        </Node>
        <ul>
          <li>
            <Node type={strategy} id="S-branches">
              Argue over four branches{variant === "cae" ? <span className="tag">Block type: decomposition</span> : null}
            </Node>
            <ul>
              {BRANCHES.map((b) => (
                <li key={b.id}>
                  {b.developed ? (
                    <div className="node dev" data-claim-id={b.id}>
                      <span className="t">Branch</span>
                      <button type="button" className="tx tog" aria-expanded={open} aria-controls={`sub-${b.id}`} onClick={() => setOpen(!open)}>
                        {b.name}
                      </button>
                      <span className="r">Developed</span>
                    </div>
                  ) : (
                    <Node type="Branch" id={b.id} status="undeveloped" cls="und">
                      {b.name}
                    </Node>
                  )}
                  {b.developed ? (
                    <div id={`sub-${b.id}`} hidden={!open}>
                      {rows ? (
                        <Cards />
                      ) : (
                        <ul>
                          {CITIES.map((city) => (
                            <li key={city.id}>
                              <Node type={strategy} id={`S-${city.id}`}>
                                Argue per outcome in {city.name}
                                {variant === "cae" ? <span className="tag">Block type: decomposition</span> : null}
                              </Node>
                              <ClaimNodes city={city} selected={known} />
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          </li>
        </ul>
      </li>
    </ul>
  );
}

export const TOP_TEXT = `Top claim: Unsupported. ${COUNTS.undeveloped} of ${COUNTS.branches} branches are deliberately undeveloped.`;
export const RESULTS_TEXT = `Developed branch: ${COUNTS.supported} of ${COUNTS.claims} claims supported; ${COUNTS.unsupported} unsupported; ${COUNTS.defeated} defeated.`;
