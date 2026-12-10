import NextLink from "next/link";
import { ClaimStatusBadge, type ClaimStatus } from "@/components/argument/ClaimStatusBadge";
import { LivingMarkStatus } from "@/components/ui/LivingMarkStatus";
import { copy } from "@/copy";
import "./data.css";

export type DataCell = { term: string; value?: string };

// One outcome level: label, then a definition list (events, observed rate, benchmark), then the status badge.
// Wide: one line of columns. At the phone width: label, then a two-column list of term and value.
// loading: placeholder cells and the `loading` mark. An absent value (the error state) reads "Not available in this run".
// Put rows in <ul className="drows">.
export function DataRow({ label, cells, status, href, selected, state = "default" }: { label: string; cells: DataCell[]; status: ClaimStatus; href?: string; selected?: boolean; state?: "default" | "loading" }) {
  const loading = state === "loading";
  return (
    <li className="drow" data-selected={selected ? "true" : undefined}>
      <h3 className="drow-label">{href ? <NextLink href={href}>{label}</NextLink> : label}</h3>
      <dl className="drow-cells">
        {cells.map((c) => (
          <div key={c.term}>
            <dt>{c.term}</dt>
            <dd>{loading ? <span className="ph" aria-hidden="true" /> : (c.value ?? copy["data.unavailable"].text)}</dd>
          </div>
        ))}
      </dl>
      <div className="drow-status">{loading ? <LivingMarkStatus state="loading" /> : <ClaimStatusBadge status={status} />}</div>
    </li>
  );
}
