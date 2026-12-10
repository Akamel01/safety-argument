import { CircleCheck, CircleDashed } from "lucide-react";
import type { Branch, OddMatrix, Snapshot } from "@/lib/snapshot.types";
import "./data.css";
import { fmt } from "./format";
import { labels } from "./labels";
import { ScrollRegion } from "./ScrollRegion";

const STATE = { covered: { Icon: CircleCheck, word: labels.covered }, gap: { Icon: CircleDashed, word: labels.gap } } as const;

// Argument coverage and defeater coverage as plain counts (defeater coverage `n/a` when none are identified), then the
// ODD matrix: one row per cell, a column per dimension, the state as word plus icon.
export function CoverageMatrix({ argument, branches, odd }: { argument?: NonNullable<Snapshot["coverage"]["argument"]>; branches: Record<string, Branch>; odd: OddMatrix }) {
  const cells = odd.cells ?? [];
  const dims = [...new Set([...Object.keys(odd.dimensions ?? {}), ...cells.flatMap((c) => Object.keys(c.at))])];
  return (
    <div className="coverage">
      {argument && (
        <p data-coverage="argument">
          <strong>{labels.argument}:</strong> <span className="num">{fmt.int(argument.covered)} {labels.of} {fmt.int(argument.total)}</span> {labels.argumentLine}
        </p>
      )}
      <ul className="dcov">
        {Object.entries(branches).map(([id, b]) => (
          <li key={id} data-coverage-branch={id}>
            <strong>{labels.defeaterCoverage}</strong> ({id}):{" "}
            <span className="num">{b.coverage === "n/a" ? labels.na : `${fmt.int(b.m)} ${labels.of} ${fmt.int(b.n)} ${labels.eliminated}`}</span>
          </li>
        ))}
      </ul>
      {cells.length > 0 && (
        <ScrollRegion label={labels.odd}>
          <table className="dtable">
            <caption>{labels.oddCaption}</caption>
            <thead>
              <tr>
                {dims.map((d) => <th key={d} scope="col">{d.replace(/_/g, " ")}</th>)}
                <th scope="col">{labels.cellState}</th>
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
