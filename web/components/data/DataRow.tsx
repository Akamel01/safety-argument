import NextLink from "next/link";
import { ClaimStatusBadge, type ClaimStatus } from "@/components/argument/ClaimStatusBadge";
import "./data.css";
import { labels } from "./labels";

export type DataCell = { term: string; value?: string };

// One outcome level: label, then a definition list (events, observed rate, benchmark), then the status badge.
// Wide: one line of columns. At the phone width: label, then a two-column list of term and value. An absent value reads
// "Not available in this run". Put rows in <ul className="drows">.
export function DataRow({ label, cells, status, href, selected }: { label: string; cells: DataCell[]; status: ClaimStatus; href?: string; selected?: boolean }) {
  return (
    <li className="drow" data-selected={selected ? "true" : undefined}>
      <h3 className="drow-label">{href ? <NextLink href={href}>{label}</NextLink> : label}</h3>
      <dl className="drow-cells">
        {cells.map((c) => (
          <div key={c.term}>
            <dt>{c.term}</dt>
            <dd>{c.value ?? labels.unavailable}</dd>
          </div>
        ))}
      </dl>
      <div className="drow-status">
        <ClaimStatusBadge status={status} />
      </div>
    </li>
  );
}
