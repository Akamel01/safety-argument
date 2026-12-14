// T084 (S3, FR-031, FR-012, SC-003): the methodology screen, one test per cell of docs/ui/05-screens/matrix.csv, named by its id.
// Needs the `?state=` switch: run it against `npm run build:proto`, with web/public/snapshot.json built from tests/fixtures/toy-results.json.
// Every number expected here is read from the snapshot files, never typed in.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { copy } from "../../copy";
import { fill } from "../../lib/fill";

type Src = { cite: string; locator: string; url: string; secondary: boolean };
type Diag = { thresholds: Record<string, number>; sampler?: Record<string, number>; fits?: Record<string, { rhat_max: number; ess_bulk_min: number; ess_tail_min: number; divergences: number; retried: boolean }> };
type Snap = { meta: { run_id: string | null; diagnostics?: Diag; sources?: Src[]; params: { threshold?: number; spreads?: number[]; mu_sd?: number; tau_scale?: number; seed?: number } } };
const read = (p: string): Snap => JSON.parse(readFileSync(join(process.cwd(), p), "utf8"));
const IDEAL = read("data/snapshot.json");
const P = IDEAL.meta.params;
const SOURCES = IDEAL.meta.sources!;
const D = IDEAL.meta.diagnostics!;
// the sampler sentence as the page fills it: every value is the snapshot's own (#79), a missing one reads "not available"
const NA = copy["methodology.diag.na"].text;
const samplerLine = (d?: Diag) => {
  const v = { ...d?.sampler, ...d?.thresholds } as Record<string, number | undefined>;
  const grouped = ["chains", "tune", "draws", "ess_bulk_min", "ess_tail_min"];
  const keys = ["chains", "tune", "draws", "target_accept", "retry_target_accept", "seed", "rhat_max", "ess_bulk_min", "ess_tail_min", "divergences_max"];
  return fill(copy["methodology.model.sampler"].text, Object.fromEntries(keys.map((k) => [k, v[k] === undefined ? NA : grouped.includes(k) ? new Intl.NumberFormat("en-US").format(v[k]!) : String(v[k])])));
};
const text = (key: keyof typeof copy) => copy[key].text;

const main = (page: Page) => page.locator("main");
const cell = (page: Page, state: string) => page.locator(`[data-cell="methodology.${state}"]`);
const go = (page: Page, state?: string) => page.goto(state ? `/methodology/?state=${state}` : "/methodology/");
const SECTIONS = ["model", "data", "priors", "rule", "spreads", "miles", "repro", "sources"] as const;
const section = (page: Page, id: (typeof SECTIONS)[number]) => main(page).locator(`section#${id}`);

test("methodology.ideal: H1, the H2 sections in order, and a labelled contents list that jumps to each", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await go(page);
  await expect(cell(page, "ideal")).toBeVisible();
  await expect(main(page).getByRole("heading", { level: 1, name: text("methodology.title"), exact: true })).toBeVisible();
  const h2 = await main(page).locator("section > h2").allInnerTexts();
  expect(h2).toEqual(SECTIONS.map((k) => text(`methodology.section.${k}`)));
  const nav = main(page).getByRole("navigation", { name: text("methodology.contents"), exact: true });
  await expect(nav.getByRole("link")).toHaveCount(SECTIONS.length);
  for (const id of SECTIONS) await expect(nav.locator(`a[href="#${id}"]`)).toHaveCount(1);
  // jumping moves focus to the heading
  await nav.locator('a[href="#rule"]').click();
  await expect(section(page, "rule").getByRole("heading", { level: 2 })).toBeFocused();
});

test("methodology.ideal: the model, the priors and the threshold come from the snapshot params", async ({ page }) => {
  await go(page);
  const m = section(page, "model");
  await expect(m.getByText(text("methodology.model.intro"), { exact: true })).toBeVisible();
  await expect(m.getByRole("region", { name: text("methodology.model.formula.label") })).toContainText("k_co ~ Poisson");
  const pr = section(page, "priors");
  await expect(pr.getByText(fill(text("methodology.priors.mu"), { mu_sd: P.mu_sd! }), { exact: true })).toBeVisible();
  await expect(pr.getByText(fill(text("methodology.priors.tau"), { tau_scale: P.tau_scale! }), { exact: true })).toBeVisible();
  await expect(pr.getByText(fill(text("methodology.priors.seed"), { seed: P.seed! }), { exact: true })).toBeVisible();
  await expect(pr.getByText(text("methodology.noparams"))).toHaveCount(0);
  const rule = section(page, "rule");
  await expect(rule.getByText(fill(text("methodology.rule.threshold"), { threshold: P.threshold! }), { exact: true })).toBeVisible();
  await expect(rule.getByText(text("methodology.rule.close"), { exact: true })).toBeVisible();
  await expect(rule.getByText(text("methodology.rule.parents"), { exact: true })).toBeVisible();
  await expect(section(page, "model").getByText(samplerLine(D), { exact: true })).toBeVisible();
  await expect(rule.getByRole("region", { name: text("methodology.rule.formula.label") })).toContainText("MCSE");
});

test("methodology.ideal: the spread set is a table of the snapshot's spreads", async ({ page }) => {
  await go(page);
  const rows = section(page, "spreads").locator("tbody tr");
  await expect(rows).toHaveCount(P.spreads!.length);
  expect(await rows.allInnerTexts()).toEqual(P.spreads!.map(String));
  await expect(section(page, "spreads").getByRole("columnheader", { name: text("data.col.spread") })).toBeVisible();
  await expect(section(page, "spreads").getByText(text("methodology.spreads.intro"), { exact: true })).toBeVisible();
});

test("methodology.ideal: miles needed is a planning approximation, and the single-city note case is explained", async ({ page }) => {
  await go(page);
  const miles = section(page, "miles");
  await expect(miles.getByText(text("methodology.miles.approx"), { exact: true })).toBeVisible();
  // FR-017: the three outcomes in order, the zero-spread case, and no miles for a claim held only by an open defeater
  await expect(miles.getByText(text("methodology.miles.order"), { exact: true })).toBeVisible();
  await expect(miles.getByText(text("methodology.miles.zero"), { exact: true })).toBeVisible();
  const f = await miles.getByRole("region", { name: text("methodology.miles.formula.label") }).innerText();
  expect(f.indexOf("(a) not attainable at the current rate")).toBeGreaterThanOrEqual(0);
  expect(f.indexOf("(b) not attainable, benchmark uncertainty dominates")).toBeGreaterThan(f.indexOf("(a)"));
  expect(f.indexOf("(c) otherwise")).toBeGreaterThan(f.indexOf("(b)"));
  expect(text("methodology.miles.order")).toContain("open defeater");
  await expect(miles.getByText(text("methodology.miles.note"), { exact: true })).toBeVisible();
  await expect(miles.getByRole("region", { name: text("methodology.miles.formula.label") })).toContainText("Gamma");
  await expect(section(page, "repro").getByText(text("methodology.repro.body"), { exact: true })).toBeVisible();
});

test("methodology.ideal: every source is listed with its locator and a link to its primary URL; no company is named as owner", async ({ page }) => {
  await go(page);
  const list = section(page, "sources").locator("li");
  await expect(list).toHaveCount(SOURCES.length);
  for (const [i, s] of SOURCES.entries()) {
    await expect(list.nth(i).locator("cite")).toHaveText(s.cite);
    await expect(list.nth(i).locator("[data-locator]")).toHaveText(s.locator);
    await expect(list.nth(i).getByRole("link")).toHaveAttribute("href", s.url);
  }
  const prose = (await Promise.all(SECTIONS.filter((s) => s !== "sources").map((s) => section(page, s).innerText()))).join("\n");
  expect(prose).not.toMatch(/waymo|conform/i);
  await expect(main(page).getByText(text("common.disclaimer"), { exact: true })).toBeVisible();
});

test("methodology.empty: N/A (static text, never empty): the ideal page, no cell of its own", async ({ page }) => {
  await go(page, "empty");
  await expect(cell(page, "ideal")).toBeVisible();
  await expect(cell(page, "empty")).toHaveCount(0);
});

test("methodology.loading: the loading mark and its sentence", async ({ page }) => {
  await go(page, "loading");
  const root = cell(page, "loading");
  await expect(root.getByRole("status").filter({ hasText: text("common.loading") })).toBeVisible();
  await expect(root.locator('[data-mark="loading"]').first()).toBeVisible();
});

test("methodology.error-network: its own sentence with Reload, the nav stays usable", async ({ page }) => {
  await go(page, "error-network");
  const root = cell(page, "error-network");
  await expect(root.getByRole("alert").filter({ hasText: text("methodology.error.network") })).toBeVisible();
  await expect(root.getByRole("button", { name: "Reload" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main", exact: true }).or(page.getByRole("navigation", { name: "Main (phone)", exact: true })).first()).toBeVisible();
});

test("methodology.signed-out: the normal render, no cookie, no sign-in prompt, no request beyond the site's own files", async ({ page, context, baseURL }) => {
  const calls: string[] = [];
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (u.origin !== new URL(baseURL!).origin || u.pathname.startsWith("/api")) calls.push(r.url());
  });
  await go(page);
  await expect(cell(page, "ideal")).toBeVisible();
  expect(await context.cookies()).toEqual([]);
  await expect(page.getByText(/sign-in|sign in/i)).toHaveCount(0);
  expect(calls).toEqual([]);
});

test("methodology.partial: no published run: the text sections show; priors, threshold and spreads read 'none yet'", async ({ page }) => {
  await go(page, "partial");
  const root = cell(page, "partial");
  await expect(root.getByText(text("state.methodology.partial"), { exact: true })).toBeVisible();
  await expect(section(page, "model").getByText(text("methodology.model.intro"), { exact: true })).toBeVisible();
  for (const id of ["priors", "rule", "spreads"] as const) await expect(section(page, id).getByText(text("methodology.noparams"), { exact: true })).toHaveCount(1);
  await expect(section(page, "spreads").locator("tbody tr")).toHaveCount(0);
  await expect(section(page, "priors").getByText(String(P.mu_sd))).toHaveCount(0);
});

test("methodology.error-validation: N/A (no input fields): the ideal page, no cell of its own", async ({ page }) => {
  await go(page, "error-validation");
  await expect(cell(page, "ideal")).toBeVisible();
  await expect(cell(page, "error-validation")).toHaveCount(0);
  await expect(main(page).locator("input, select, textarea")).toHaveCount(0);
});

test("methodology.permission-denied: N/A (every role may read): the ideal page, no cell of its own", async ({ page }) => {
  await go(page, "permission-denied");
  await expect(cell(page, "ideal")).toBeVisible();
  await expect(cell(page, "permission-denied")).toHaveCount(0);
});

test("methodology.offline: the banner with the waiting mark, and the loaded page stays readable", async ({ page, context }) => {
  await go(page, "offline");
  const root = cell(page, "offline");
  await expect(root.locator(".offline").getByText(text("common.offline"), { exact: true })).toBeVisible();
  await expect(root.locator('.offline [data-mark="waiting"]')).toBeVisible();
  await context.setOffline(true);
  await expect(root.getByRole("heading", { level: 1, name: text("methodology.title") })).toBeVisible();
  await expect(section(page, "rule").getByText(text("methodology.rule.close"), { exact: true })).toBeVisible();
  await context.setOffline(false);
});

test("methodology.extreme-content: formulas scroll in their own focusable region, long text wraps at 320", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await go(page, "extreme-content");
  const root = cell(page, "extreme-content");
  await expect(root.getByTestId("extreme")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "no sideways scroll at 320").toBe(true);
  const region = root.getByRole("region", { name: text("methodology.model.formula.label") });
  await expect(region).toHaveAttribute("tabindex", "0");
});

// the blocker: the plain and the proto build both prerender the whole page into out/methodology/index.html
test("methodology.prerendered: the static HTML holds the sections, the numbers and the source links without running scripts", async ({ browser, baseURL }) => {
  const html = readFileSync(join(process.cwd(), "out/methodology/index.html"), "utf8").replace(/<script[\s\S]*?<\/script>/g, "");
  const needles = [
    text("methodology.title"),
    text("methodology.rule.close"),
    text("methodology.miles.note"),
    text("methodology.repro.body"),
    fill(text("methodology.priors.mu"), { mu_sd: P.mu_sd! }),
    fill(text("methodology.rule.threshold"), { threshold: P.threshold! }),
    SOURCES[0].url,
  ];
  const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  for (const t of needles) expect(html, t).toContain(esc(t));
  const ctx = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto("/methodology/");
  await expect(main(page).getByRole("heading", { level: 1, name: text("methodology.title") })).toBeVisible();
  await expect(section(page, "sources").locator("li")).toHaveCount(SOURCES.length);
  await ctx.close();
});

// #79: the sampler settings, thresholds and per-fit summary come from meta.diagnostics, never from copy
test("methodology.ideal: the sampler sentence carries the snapshot's settings and thresholds, and every fit has a row", async ({ page }) => {
  expect(D.sampler, "the toy results carry sampler settings").toBeDefined();
  await go(page);
  const m = section(page, "model");
  const line = samplerLine(D);
  expect(line).not.toContain("{");
  expect(line).not.toContain(NA);
  for (const v of [...Object.values(D.sampler!), ...Object.values(D.thresholds)]) expect(line).toContain(new Intl.NumberFormat("en-US").format(v));
  await expect(m.getByText(line, { exact: true })).toBeVisible();
  const rows = m.locator("table.fits tbody tr");
  await expect(rows).toHaveCount(Object.keys(D.fits!).length);
  for (const [i, [key, f]] of Object.entries(D.fits!).entries()) {
    const row = rows.nth(i);
    await expect(row.getByRole("rowheader")).toHaveText(key);
    await expect(row.locator("td").nth(0)).toHaveText(f.rhat_max.toFixed(8).slice(0, -4));
    await expect(row.locator("td").nth(3)).toHaveText(new Intl.NumberFormat("en-US").format(f.divergences));
    await expect(row.locator("td").nth(1)).toHaveText(new Intl.NumberFormat("en-US").format(Math.floor(f.ess_bulk_min)));
    await expect(row.locator("td").nth(4)).toHaveText(copy[f.retried ? "methodology.diag.yes" : "methodology.diag.no"].text);
  }
});

test("methodology.partial: diagnostics missing from the snapshot read 'not available', never a number", async ({ page }) => {
  await go(page, "partial");
  const m = section(page, "model");
  await expect(m.getByText(samplerLine(undefined), { exact: true })).toBeVisible();
  await expect(m.getByText(text("methodology.diag.fits.none"), { exact: true })).toBeVisible();
  await expect(m.locator("table.fits")).toHaveCount(0);
});
