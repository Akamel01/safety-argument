// T042 (S3, FR-030, FR-032, FR-024, FR-025, FR-026, SC-003): the data patterns on the dev-only gallery, fed by the fixture
// snapshot. Needs a build with NEXT_PUBLIC_GALLERY=1 (npm run build:proto). Expected text is computed here from the
// fixture file, not from the component's helper, so a formatting slip in the helper shows.
import { expect, test, type Locator, type Page } from "@playwright/test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { dataPatternsFixture, dataPatternsStatus } from "../../lib/fixtures/data-patterns";

type Defeater = { id: string; status: string; target: string; reason: string };
const STATUS_WORD: Record<string, string> = { supported: "Supported", unsupported: "Unsupported", defeated: "Defeated", "too-close-to-call": "Too close to call" };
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
  expect(slice.elements).toEqual(snap.elements); // whole elements, not ids
});

test("patterns-data.copy: labels live in web/copy/data.ts, labels.ts is gone", () => {
  const dir = join(__dirname, "..", "..");
  expect(existsSync(join(dir, "components", "data", "labels.ts"))).toBe(false);
  // hand-written, inside web/copy so the FR-013 scan covers it, and build-copy keeps it
  const data = readFileSync(join(dir, "copy", "data.ts"), "utf8");
  expect(data).toContain("hand-written until the operator approves adding data.* rows to microcopy.csv");
  expect(data).toContain('"data.col.plt1"');
  expect(readFileSync(join(dir, "scripts", "build-copy.mjs"), "utf8")).toContain("data.ts");
  expect(readFileSync(join(dir, "copy", "index.ts"), "utf8")).toContain('from "./data"');
  const comps = ["CoverageMatrix", "DataRow", "DefeaterLedger", "ResultsTable", "ScrollRegion"].map((c) => readFileSync(join(dir, "components", "data", `${c}.tsx`), "utf8")).join("\n");
  expect(comps).not.toMatch(/from "\.\/labels"/);
});

test("patterns-data.DataRow.loading: placeholder cells and the loading mark", async ({ page }) => {
  const row = g(page, "DataRow.loading").locator("li.drow");
  await expect(row.locator(".ph").first()).toBeVisible();
  await expect(row.getByRole("status")).toHaveAttribute("data-mark", "loading");
  await expect(row.getByText("Not available in this run")).toHaveCount(0);
});

test("patterns-data.DefeaterLedger.loading and error", async ({ page }) => {
  await expect(g(page, "DefeaterLedger.loading").getByRole("status")).toHaveAttribute("data-mark", "loading");
  const e = g(page, "DefeaterLedger.error");
  await expect(e.getByRole("alert")).toContainText("The ledger could not load");
  await expect(e.getByRole("button", { name: "Reload" })).toBeVisible();
});

test("patterns-data.CoverageMatrix.loading, error and empty", async ({ page }) => {
  await expect(g(page, "CoverageMatrix.loading").getByRole("status")).toHaveAttribute("data-mark", "loading");
  await expect(g(page, "CoverageMatrix.error").getByRole("alert")).toContainText("Not available in this run");
  const empty = g(page, "CoverageMatrix.empty");
  await expect(empty.getByRole("status")).toContainText("not available in this run");
  await expect(empty.locator("table")).toHaveCount(0);
});

test("patterns-data.axe: the data section has no WCAG A or AA violations at 375 and 1280", async ({ page }) => {
  const ids = ["DataRow.default", "DataRow.loading", "DataRow.error", "ResultsTable.default", "ResultsTable.empty", "DefeaterLedger.default", "DefeaterLedger.empty", "DefeaterLedger.loading", "DefeaterLedger.error", "CoverageMatrix.default", "CoverageMatrix.loading", "CoverageMatrix.error", "CoverageMatrix.empty"];
  for (const width of [375, 1280]) {
    await size(page, width);
    let b = new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]);
    for (const id of ids) b = b.include(`[data-g="${id}"]`);
    const r = await b.analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`), `at ${width}`).toEqual([]);
  }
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
  await expect(w.getByRole("columnheader")).toHaveText(["Benchmark spread", "Posterior median", "Ninety-five percent interval", "P(RR < 1)", "Status"]);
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
    // status is an input (Python decides it); the gallery fixture supplies one per spread, mixed on purpose
    await expect(cells.nth(4)).toHaveText(STATUS_WORD[dataPatternsStatus[s]]);
  }
  expect(new Set(Object.values(dataPatternsStatus)).size).toBeGreaterThan(1);
  expect(Object.values(dataPatternsStatus)).toEqual(expect.arrayContaining(["defeated", "too-close-to-call"]));
});

test("patterns-data.ResultsTable: derives no status of its own", () => {
  expect(readFileSync(join(__dirname, "..", "..", "components", "data", "ResultsTable.tsx"), "utf8")).not.toMatch(/p_?[lL]t1\s*>=|threshold/);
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
  // expected from the fixture: status order open, residual, eliminated, then id
  const order = ["open", "residual", "eliminated"];
  const all = [...snap.ledger].sort((a: Defeater, b: Defeater) => order.indexOf(a.status) - order.indexOf(b.status) || a.id.localeCompare(b.id));
  const total = all.length;
  const ids = w.locator("tbody tr th");
  await expect(ids).toHaveText(all.map((d: Defeater) => d.id));
  await expect(w.locator("tbody tr").first().locator("td").nth(3)).toContainText(all[0].reason);
  await expect(w.locator("tbody tr").first().locator(".defeater-chip")).toHaveAttribute("data-status", all[0].status);

  const branch = w.locator("label", { hasText: "Branch" }).locator("select");
  const status = w.locator("label", { hasText: "Status" }).locator("select");
  expect(await branch.evaluate((el) => el.tagName)).toBe("SELECT");
  expect(await status.evaluate((el) => el.tagName)).toBe("SELECT");
  await expect(w.getByRole("status")).toHaveText(`${total} of ${total} defeaters shown`);

  const residual = all.filter((d: Defeater) => d.status === "residual");
  await status.selectOption({ label: "Residual" });
  await expect(ids).toHaveText(residual.map((d: Defeater) => d.id));
  await expect(w.getByRole("status")).toHaveText(`${residual.length} of ${total} defeaters shown`);

  // the branch of a defeater is the branch whose subtree holds its target
  const byId = new Map<string, { supportedBy?: string[] }>(snap.elements.map((e: { id: string; supportedBy?: string[] }) => [e.id, e]));
  const inBranch = (b: string, id: string): boolean => b === id || (byId.get(b)?.supportedBy ?? []).some((c) => inBranch(c, id));
  await status.selectOption({ label: "All" });
  for (const b of Object.keys(snap.branches)) {
    const want = all.filter((d: Defeater) => inBranch(b, d.target));
    await branch.selectOption(b);
    await expect(w.getByRole("status")).toHaveText(`${want.length} of ${total} defeaters shown`);
    if (want.length) await expect(ids).toHaveText(want.map((d: Defeater) => d.id));
    else await expect(w.getByText("No defeater matches these filters.")).toBeVisible();
  }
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
