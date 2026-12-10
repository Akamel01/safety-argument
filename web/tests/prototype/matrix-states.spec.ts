// T014 (S3): every row of docs/ui/05-screens/matrix.csv. A real state carries data-cell="<screen>.<state>";
// an N/A row shows the ideal page and no data-cell for that state. Named prototype.<screen>.<state>.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { STATE_COPY } from "../../lib/copy";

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
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

const ROUTES: Record<string, string> = {
  home: "/",
  "argument-gsn": "/argument/",
  "argument-cae": "/argument/cae/",
  claim: "/claims/G-phx-any/",
  confidence: "/confidence/",
  methodology: "/methodology/",
  sources: "/sources/",
  standards: "/standards/",
  "owner-panel": "/owner/",
  "owner-run": "/owner/runs/fx-run-0003/",
  "owner-draft": "/owner/draft/",
  "auth-callback": "/owner/callback/",
};

const [, ...rows] = parseCsv(readFileSync(join(process.cwd(), "../docs/ui/05-screens/matrix.csv"), "utf8")).filter((r) => r.length > 1);

test("matrix has 130 rows, 17 of them N/A", () => {
  expect(rows).toHaveLength(130);
  expect(rows.filter((r) => r[2].startsWith("N/A"))).toHaveLength(17);
});

for (const [screen, state, spec] of rows) {
  test(`prototype.${screen}.${state}`, async ({ page }) => {
    await page.goto(`${ROUTES[screen]}?state=${state}`);
    const root = page.locator(`[data-cell="${screen}.${state}"]`);
    if (spec.startsWith("N/A")) {
      await expect(page.locator(`[data-cell="${screen}.ideal"]`)).toBeVisible();
      await expect(root).toHaveCount(0);
      return;
    }
    await expect(root).toBeVisible();
    const copy = STATE_COPY[`${screen}.${state}`] ?? STATE_COPY[state];
    if (state === "extreme-content") {
      // the long content is really rendered and does not make the page scroll sideways
      await expect(root.getByTestId("extreme")).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    } else if (copy) {
      // the state shows its own copy, with the status or alert role where it has one
      await expect(root.getByText(copy.text).first()).toBeVisible(); // not exact: a Notice prefixes its kind in visually hidden words
      if (copy.kind === "status") await expect(root.getByRole("status").filter({ hasText: copy.text })).toBeVisible();
      if (copy.kind === "error") await expect(root.getByRole("alert").filter({ hasText: copy.text })).toBeVisible();
    } else {
      // no copy of its own (ideal, or a state the screen ignores): the page is the normal one, with no alert
      await expect(root.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(root.getByRole("alert")).toHaveCount(0);
    }
  });
}
