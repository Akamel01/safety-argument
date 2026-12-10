import { CircleCheck, CircleDashed } from "lucide-react";
import { LivingMarkStatus } from "@/components/ui/LivingMarkStatus";
import { Notice } from "@/components/ui/Notice";
import { copy } from "@/copy";
import { fill } from "@/lib/fill";
import type { Branch, OddMatrix, Snapshot } from "@/lib/snapshot.types";
import "./data.css";
import { fmt } from "./format";
import { ScrollRegion } from "./ScrollRegion";

const STATE = { covered: { Icon: CircleCheck, word: copy["data.odd.covered"].text }, gap: { Icon: CircleDashed, word: copy["data.odd.gap"].text } } as const;

// Argument coverage and defeater coverage as plain counts (defeater coverage `n/a` when none are identified), then the
// ODD matrix. The ODD matrix is one row per cell, one column per dimension, the state as word plus icon: a cell is a
// combination across dimensions (city, road type, time of day, weather, speed band), and a row per dimension value would
// lose which values were covered together. loading shows the mark, error says "Not available in this run", and no data
// at all reads as the partial notice.
export function CoverageMatrix({ argument, branches, odd, state = "default" }: { argument?: NonNullable<Snapshot["coverage"]["argument"]>; branches: Record<string, Branch>; odd: OddMatrix; state?: "default" | "loading" | "error" }) {
  if (state === "loading") return <LivingMarkStatus state="loading" />;
  if (state === "error") return <Notice variant="error">{copy["data.unavailable"].text}</Notice>;
  const cells = odd.cells ?? [];
  if (!argument && Object.keys(branches).length === 0 && cells.length === 0) return <Notice variant="caution">{copy["state.confidence.partial"].text}</Notice>;
  const dims = [...new Set([...Object.keys(odd.dimensions ?? {}), ...cells.flatMap((c) => Object.keys(c.at))])];
  return (
    <div className="coverage">
      {argument && <p data-coverage="argument">{fill(copy["data.coverage.argument"].text, { covered: fmt.int(argument.covered), total: fmt.int(argument.total) })}</p>}
      <ul className="dcov">
        {Object.entries(branches).map(([id, b]) => (
          <li key={id} data-coverage-branch={id}>
            {b.coverage === "n/a"
              ? fill(copy["data.coverage.defeater.na"].text, { branch: id })
              : fill(copy["data.coverage.defeater"].text, { branch: id, m: fmt.int(b.m), n: fmt.int(b.n) })}
          </li>
        ))}
      </ul>
      {cells.length > 0 && (
        <ScrollRegion label={copy["data.odd.title"].text}>
          <table className="dtable">
            <caption>{copy["data.odd.caption"].text}</caption>
            <thead>
              <tr>
                {dims.map((d) => <th key={d} scope="col">{d.replace(/_/g, " ")}</th>)}
                <th scope="col">{copy["data.odd.state"].text}</th>
              </tr>
            </thead>
            <tbody>
              {cells.map((c, i) => {
                const { Icon, word } = STATE[c.state];
                return (
                  <tr key={i}>
                    {dims.map((d) => <td key={d}>{c.at[d] ?? ""}</td>)}
                    <td data-state={c.state}>
                      <span className="cov-state">
                        <Icon className="ic" strokeWidth={1.5} aria-hidden="true" />
                        <span>{word}</span>
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </ScrollRegion>
      )}
    </div>
  );
}
