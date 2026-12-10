// T042 (S3, FR-030, FR-032, FR-024, FR-025, FR-026, SC-003): the data patterns on the dev-only gallery, fed by the fixture
// snapshot. Needs a build with NEXT_PUBLIC_GALLERY=1 (npm run build:proto). Expected text is computed here from the
// fixture file, not from the component's helper, so a formatting slip in the helper shows.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { dataPatternsFixture } from "../../lib/fixtures/data-patterns";

const snap = JSON.parse(readFileSync(join(__dirname, "..", "..", "..", "tests", "fixtures", "snapshot.full.json"), "utf8"));
const g = (page: Page, id: string) => page.locator(`[data-g="${id}"]`);
const size = (page: Page, width: number) => page.setViewportSize({ width, height: 800 });
const box = async (l: Locator) => (await l.boundingBox())!;

test.beforeEach(async ({ page }) => {
  await page.goto("/gallery/");
});

test("patterns-data.fixture: the gallery slice matches tests/fixtures/snapshot.full.json", () => {
  const slice = JSON.parse(JSON.stringify(dataPatternsFixture));
  expect(slice.claims["G-rr-4"]).toEqual(snap.claims["G-rr-4"]);
  for (const k of ["branches", "ledger", "coverage", "odd"]) expect(slice[k], k).toEqual(snap[k]);
  expect(slice.meta.params.threshold).toBe(snap.meta.params.threshold);
  expect(slice.elements.map((e: { id: string }) => e.id)).toEqual(snap.elements.map((e: { id: string }) => e.id));
});

test("patterns-data.DataRow: stacks to label then a two-column list at 375, one line at 1280", async ({ page }) => {
  const row = g(page, "DataRow.default").locator("li.drow");
  const leaf = snap.claims["G-rr-4"].leaf;
  await expect(row.locator("dd").first()).toHaveText(String(leaf.events.value));
  await expect(row.getByText("Unsupported")).toBeVisible();

  await size(page, 375);
  const label = await box(row.locator(".drow-label"));
  const dts = row.locator("dt");
  const dds = row.locator("dd");
  const [t0, d0, t1] = [await box(dts.nth(0)), await box(dds.nth(0)), await box(dts.nth(1))];
  expect(t0.y).toBeGreaterThan(label.y + label.height - 1);
  expect(d0.x).toBeGreaterThan(t0.x + t0.width - 1); // term and value side by side
  expect(Math.abs(d0.y - t0.y)).toBeLessThan(4);
  expect(t1.y).toBeGreaterThan(t0.y); // next pair below
  expect(t1.x).toBeCloseTo(t0.x, 0); // same two columns
  expect(await row.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);

  await size(page, 1280);
  const [a, b] = [await box(dts.nth(0)), await box(dts.nth(1))];
  expect(b.x).toBeGreaterThan(a.x);
  expect(Math.abs(b.y - a.y)).toBeLessThan(4);
});

test("patterns-data.DataRow.error: an absent value says so", async ({ page }) => {
  const row = g(page, "DataRow.error").locator("li.drow");
  await expect(row.getByText("Not available in this run").first()).toBeVisible();
  await expect(row.getByText("Status unavailable")).toBeVisible();
});

test("patterns-data.ResultsTable: per spread median, interval, P(RR < 1), status; caption names the unit", async ({ page }) => {
  const w = g(page, "ResultsTable.default");
  await expect(w.locator("caption")).toContainText("Rate ratio");
  await expect(w.getByRole("columnheader")).toHaveText(["Benchmark spread", "Posterior median", "95% interval", "P(RR < 1)", "Status"]);
  const res = snap.claims["G-rr-4"].leaf.results;
  const spreads = Object.keys(res).sort((a, b) => Number(a) - Number(b));
  const rows = w.locator("tbody tr");
  await expect(rows).toHaveCount(spreads.length);
  for (const [i, s] of spreads.entries()) {
    const r = res[s];
    const cells = rows.nth(i).locator("th, td");
    await expect(cells.nth(0)).toHaveText(String(Number(s)));
    await expect(cells.nth(1)).toHaveText(r.median.toFixed(2));
    await expect(cells.nth(2)).toHaveText(`${r.interval[0].toFixed(2)} to ${r.interval[1].toFixed(2)}`);
    await expect(cells.nth(3)).toHaveText(r.p_lt1.toFixed(3));
    await expect(cells.nth(4)).toHaveText("Unsupported");
  }
});

test("patterns-data.ResultsTable.empty: a partial notice, no table", async ({ page }) => {
  const w = g(page, "ResultsTable.empty");
  await expect(w.getByRole("status")).toContainText("not available in the published run");
  await expect(w.locator("table")).toHaveCount(0);
});

test("patterns-data.regions: every table scrolls inside a labelled, focusable region, with a hint when it overflows", async ({ page }) => {
  for (const width of [375, 1280]) {
    await size(page, width);
    for (const id of ["ResultsTable.default", "DefeaterLedger.default", "CoverageMatrix.default"]) {
      const regions = g(page, id).getByRole("region");
      const n = await regions.count();
      expect(n, id).toBeGreaterThan(0);
      for (let i = 0; i < n; i++) {
        const r = regions.nth(i);
        await expect(r).toHaveAttribute("tabindex", "0");
        expect(((await r.getAttribute("aria-label")) ?? "").length, id).toBeGreaterThan(0);
        const over = await r.evaluate((el) => el.scrollWidth > el.clientWidth);
        const hint = r.locator("xpath=following-sibling::*[contains(@class,'scroll-hint')]");
        if (over) await expect(hint, `${id} at ${width}`).toBeVisible();
        else await expect(hint, `${id} at ${width}`).toBeHidden();
        await r.focus();
        await expect(r).toBeFocused();
      }
    }
    // the page itself never scrolls sideways
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
  await size(page, 375);
  const ledger = g(page, "DefeaterLedger.default").getByRole("region");
  expect(await ledger.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
});

test("patterns-data.DefeaterLedger: sorted by status then id, filtered by native selects", async ({ page }) => {
  const w = g(page, "DefeaterLedger.default");
  await expect(w.getByRole("columnheader")).toHaveText(["Id", "Type", "Target", "Status", "Reason"]);
  const ids = w.locator("tbody tr th");
  await expect(ids).toHaveText(["D-open", "D-res", "D-elim"]); // open, residual, eliminated
  await expect(w.locator("tbody tr").first().locator("td").nth(3)).toContainText(snap.ledger[0].reason);
  await expect(w.locator("tbody tr").first().locator(".defeater-chip")).toHaveAttribute("data-status", "open");

  const branch = w.locator("label", { hasText: "Branch" }).locator("select");
  const status = w.locator("label", { hasText: "Status" }).locator("select");
  expect(await branch.evaluate((el) => el.tagName)).toBe("SELECT");
  expect(await status.evaluate((el) => el.tagName)).toBe("SELECT");
  await expect(w.getByRole("status")).toHaveText("3 of 3 defeaters shown");

  await status.selectOption({ label: "Residual" });
  await expect(ids).toHaveText(["D-res"]);
  await expect(w.getByRole("status")).toHaveText("1 of 3 defeaters shown");

  await status.selectOption({ label: "All" });
  await branch.selectOption("G-collision");
  await expect(ids).toHaveText(["D-open", "D-res", "D-elim"]);
  await branch.selectOption("G-monitor");
  await expect(w.getByText("No defeater matches these filters.")).toBeVisible();
  await expect(w.getByRole("status")).toHaveText("0 of 3 defeaters shown");
});

test("patterns-data.DefeaterLedger.empty: says what to do", async ({ page }) => {
  const w = g(page, "DefeaterLedger.empty");
  await expect(w.getByRole("button", { name: "Reload" })).toBeVisible();
});

test("patterns-data.CoverageMatrix: counts, n/a, and covered or gap as word plus icon", async ({ page }) => {
  const w = g(page, "CoverageMatrix.default");
  const a = snap.coverage.argument;
  await expect(w.locator('[data-coverage="argument"]')).toContainText(`${a.covered} of ${a.total}`);
  const col = snap.branches["G-collision"];
  await expect(w.locator('[data-coverage-branch="G-collision"]')).toContainText(`${col.m} of ${col.n}`);
  await expect(w.locator('[data-coverage-branch="G-monitor"]')).toContainText("n/a");

  const rows = w.locator("tbody tr");
  await expect(rows).toHaveCount(snap.odd.cells.length);
  for (const [i, c] of snap.odd.cells.entries()) {
    const cell = rows.nth(i).locator("td").last();
    await expect(cell).toHaveText(c.state === "covered" ? "Covered" : "Gap");
    await expect(cell.locator("svg")).toHaveCount(1);
    await expect(cell.locator("svg")).toHaveAttribute("aria-hidden", "true");
    for (const v of Object.values(c.at)) await expect(rows.nth(i)).toContainText(v as string);
  }
});
