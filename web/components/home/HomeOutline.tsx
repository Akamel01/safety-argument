"use client";
import { useState } from "react";
import { ArgumentNode } from "@/components/argument/ArgumentNode";
import { DisclosureToggle } from "@/components/argument/DisclosureToggle";
import { DataRow } from "@/components/data/DataRow";
import { copy } from "@/copy";
import type { HomeBranch, HomeModel } from "./model";
import { withClaim } from "@/lib/selection";
import "./home.css";

const claimHref = (id: string) => `/claims/${id}/`; // a leaf claim has its own page
const argumentHref = (id: string) => withClaim("/argument/", id); // the top claim and branches open in the argument view

function Branch({ b, linkRows }: { b: HomeBranch; linkRows: boolean }) {
  const [open, setOpen] = useState(true);
  const id = b.el.id;
  const rows = b.rows.length > 0;
  return (
    <li>
      <ArgumentNode
        el={b.el}
        view="gsn"
        status={b.status}
        href={argumentHref(id)}
        toggle={rows ? <DisclosureToggle open={open} onToggle={() => setOpen(!open)} controls={`sub-${id}`} label={`${copy["argview.supports"].text} ${id}`} /> : null}
      />
      {rows ? (
        <div id={`sub-${id}`} hidden={!open}>
          <p className="unit">{copy["home.outline.unit"].text}</p>
          <ul className="drows">
            {b.rows.map((r) => (
              <DataRow
                key={r.id}
                label={r.id}
                href={linkRows ? claimHref(r.id) : undefined}
                status={r.status}
                cells={[
                  { term: copy["data.col.miles"].text, value: r.miles },
                  { term: copy["data.col.events"].text, value: r.events },
                  { term: copy["data.col.observed"].text, value: r.observed },
                  { term: copy["data.col.benchmark"].text, value: r.benchmark },
                ]}
              />
            ))}
          </ul>
        </div>
      ) : null}
    </li>
  );
}

// Top claim, the strategy and the branches as nested lists (the ArgumentNode pattern); the developed branch opens onto one DataRow per claim.
export function HomeOutline({ model }: { model: HomeModel }) {
  const branches = (
    <ul>
      {model.branches.map((b) => (
        <Branch key={b.el.id} b={b} linkRows={model.linkRows} />
      ))}
    </ul>
  );
  return (
    <section className="tree" aria-labelledby="home-outline">
      <h2 id="home-outline">{copy["home.outline.title"].text}</h2>
      <ul>
        <li>
          <ArgumentNode el={model.top.el} view="gsn" status={model.top.status} href={argumentHref(model.top.el.id)} />
          {model.strategy ? (
            <ul>
              <li>
                <ArgumentNode el={model.strategy} view="gsn" />
                {branches}
              </li>
            </ul>
          ) : (
            branches
          )}
        </li>
      </ul>
    </section>
  );
}
