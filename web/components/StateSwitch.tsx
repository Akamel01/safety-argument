"use client";
// T015: the prototype's state switch: one link per real state of this screen, plus the matrix spec of the active cell.
import Link from "next/link";
import type { Cell } from "@/lib/cells";

export function StateSwitch({ screen, cells, active }: { screen: string; cells: Cell[]; active: string }) {
  // the env test is written inline so the bundler folds it and drops the whole switch from a plain build
  if (process.env.NEXT_PUBLIC_STATE_SWITCH !== "1") return null;
  const spec = cells.find((c) => c.state === active)?.spec;
  return (
    <aside className="switch-panel" aria-label="Prototype state switch">
      <p>
        Prototype states for <code>{screen}</code> (fixture data):
      </p>
      <ul>
        {cells.map((c) => (
          <li key={c.state}>
            <Link href={`?state=${c.state}`} aria-current={c.state === active ? "true" : undefined} scroll={false}>
              {c.state}
            </Link>
          </li>
        ))}
      </ul>
      {spec ? <p className="spec">{spec}</p> : null}
    </aside>
  );
}
