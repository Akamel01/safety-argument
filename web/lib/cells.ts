// Build-time read of docs/ui/05-screens/matrix.csv (server side, prototype only): the real states of a screen.
// N/A rows are left out, so ?state=<n/a state> falls back to ideal.
import { readFileSync } from "node:fs";
import { join } from "node:path";

export type Cell = { state: string; spec: string; mark: string };

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === ",") {
      row.push(cell);
      cell = "";
    } else if (c === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else if (c !== "\r") cell += c;
  }
  return rows;
}

export function cellsFor(screen: string): Cell[] {
  const rows = parseCsv(readFileSync(join(process.cwd(), "../docs/ui/05-screens/matrix.csv"), "utf8"));
  return rows
    .filter((r) => r[0] === screen && !r[2].startsWith("N/A"))
    .map((r) => ({ state: r[1], spec: r[2], mark: r[3] ?? "" }));
}
