import { ClaimStatusBadge, type ClaimStatus } from "@/components/argument/ClaimStatusBadge";
import { Button } from "@/components/ui/Button";
import { LivingMarkStatus } from "@/components/ui/LivingMarkStatus";
import { Notice } from "@/components/ui/Notice";
import { copy } from "@/copy";
import type { Leaf } from "@/lib/snapshot.types";
import "./data.css";
import { fmt } from "./format";
import { labels } from "./labels";
import { ScrollRegion } from "./ScrollRegion";

export type ResultRow = { spread: string; median: number; interval: readonly number[]; pLt1: number; status: ClaimStatus };

/** Rows from a claim's leaf results, spreads in numeric order; a spread is supported when P(RR < 1) reaches the threshold. */
export function resultRows(results: NonNullable<Leaf["results"]>, threshold: number): ResultRow[] {
  return Object.entries(results)
    .sort(([a], [b]) => Number(a) - Number(b))
    .map(([spread, r]) => ({ spread, median: r.median, interval: r.interval, pLt1: r.p_lt1, status: r.p_lt1 >= threshold ? "supported" : "unsupported" }));
}

// Per benchmark spread: median, 95% interval, P(RR < 1), status. The caption names the unit.
export function ResultsTable({ rows, state = "default" }: { rows: ResultRow[]; state?: "default" | "loading" | "error" }) {
  if (state === "loading") return <LivingMarkStatus state="loading" />;
  if (state === "error") return <Notice variant="error">{labels.unavailable}</Notice>;
  if (rows.length === 0)
    return (
      <Notice variant="caution" action={<Button href="/confidence/">{copy["claim.partial"].action}</Button>}>
        {copy["claim.partial"].text}
      </Notice>
    );
  return (
    <ScrollRegion label={copy["claim.section.results"].text}>
      <table className="dtable">
        <caption>{labels.resultsCaption}</caption>
        <thead>
          <tr>
            <th scope="col">{labels.spread}</th>
            <th scope="col">{labels.median}</th>
            <th scope="col">{labels.interval}</th>
            <th scope="col">{labels.pLt1}</th>
            <th scope="col">{labels.status}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.spread}>
              <th scope="row" className="num">{fmt.spread(Number(r.spread))}</th>
              <td className="num">{fmt.ratio(r.median)}</td>
              <td className="num">{fmt.interval(r.interval)}</td>
              <td className="num">{fmt.prob(r.pLt1)}</td>
              <td><ClaimStatusBadge status={r.status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollRegion>
  );
}
