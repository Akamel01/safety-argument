import { Link } from "@/components/ui/Link";
import { copy } from "@/copy";
import { fill } from "@/lib/fill";
import type { ElRef, Row, Section } from "./model";

const REL = ["addresses", "partial", "gap"] as const;
const label = {
  clause: copy["standards.col.clause"].text,
  title: copy["standards.col.title"].text,
  addresses: copy["standards.relation.addresses"].text,
  partial: copy["standards.relation.partial"].text,
  gap: copy["standards.relation.gap"].text,
  level: copy["standards.col.level"].text,
};
const LEVEL = { P: copy["standards.level.p"].text, OP: copy["standards.level.op"].text, TOC: copy["standards.level.toc"].text } as const;
const levelWord = (r: Row) => (r.level === "SECONDARY" ? fill(copy["standards.level.secondary"].text, { source: r.source!.cite }) : LEVEL[r.level]);

function Els({ refs }: { refs: ElRef[] }) {
  return refs.map((e) => (
    <span key={e.id} className="uid" data-element={e.id}>
      {e.href ? <Link href={e.href}>{e.id}</Link> : e.id}{" "}
    </span>
  ));
}

// The coverage matrix of one standard: a row per catalogue clause with the elements that address it, address it in part, or leave it a gap, and its level word.
// A table from 1024; below that each clause is a group of labelled lines (CSS only, the roles keep the table semantics). Clause number and title only, never clause text.
// `limit` shows the first rows; the rest stay in the HTML, hidden.
export function StandardsMatrix({ section, limit }: { section: Section; limit?: number }) {
  return (
    <table className="stable std-table" role="table" data-testid="standards-matrix">
      <caption className="vh">{section.name}</caption>
      <thead>
        <tr role="row">
          {(["clause", "title", ...REL, "level"] as const).map((k) => (
            <th key={k} scope="col" role="columnheader">
              {label[k]}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {section.rows.map((r, i) => {
          const none = REL.every((k) => r[k].length === 0);
          return (
            <tr key={r.key} role="row" data-key={r.key} data-level={r.level} hidden={limit !== undefined && i >= limit}>
              <td role="cell" data-label={label.clause} data-col="clause">
                {r.clause}
              </td>
              <td role="cell" data-label={label.title} data-col="title">
                {r.title}
              </td>
              {REL.map((k) => (
                <td key={k} role="cell" data-label={label[k]} data-col={k}>
                  {k === "addresses" && none ? copy["standards.row.none"].text : <Els refs={r[k]} />}
                </td>
              ))}
              <td role="cell" data-label={label.level} data-col="level">
                <span className="lvl">{levelWord(r)}</span> <Link href={r.url}>{copy["claim.source.link"].text}</Link>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
