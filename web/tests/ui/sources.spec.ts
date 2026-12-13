// T084 (S3, FR-031, FR-012, SC-003): the sources screen, one test per cell of docs/ui/05-screens/matrix.csv, named by its id.
// Needs the `?state=` switch: run it against `npm run build:proto`, with web/public/snapshot.json built from tests/fixtures/toy-results.json.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { copy } from "../../copy";
import { box } from "../box";

type Src = { cite: string; locator: string; url: string; secondary: boolean };
type Snap = { meta: { sources?: Src[] }; claims: Record<string, unknown>; odd: unknown; vru: unknown };
const IDEAL: Snap = JSON.parse(readFileSync(join(process.cwd(), "data/snapshot.json"), "utf8"));
const SOURCES = IDEAL.meta.sources!;
const text = (key: keyof typeof copy) => copy[key].text;

// where a source is cited, worked out again from the snapshot: a source object equal to it inside a claim, the ODD matrix or the VRU block
const same = (a: Src, b: Src) => a.cite === b.cite && a.locator === b.locator && a.url === b.url;
const cites = (node: unknown, s: Src): boolean => {
  if (Array.isArray(node)) return node.some((n) => cites(n, s));
  if (node && typeof node === "object") {
    const o = node as Record<string, unknown>;
    return ("cite" in o && "url" in o && same(o as unknown as Src, s)) || Object.values(o).some((v) => cites(v, s));
  }
  return false;
};
const usedBy = (s: Src) => Object.entries(IDEAL.claims).filter(([, c]) => cites(c, s)).map(([id]) => id).sort();
const areas = (s: Src) => [cites(IDEAL.odd, s) ? text("sources.usedby.odd") : "", cites(IDEAL.vru, s) ? text("sources.usedby.vru") : ""].filter(Boolean);

const main = (page: Page) => page.locator("main");
const cell = (page: Page, state: string) => page.locator(`[data-cell="sources.${state}"]`);
const go = (page: Page, state?: string) => page.goto(state ? `/sources/?state=${state}` : "/sources/");
const rows = (page: Page) => main(page).locator("tbody tr");

test("sources.ideal: H1, and one row per snapshot source with citation, locator and the URL as a link", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await go(page);
  await expect(cell(page, "ideal")).toBeVisible();
  await expect(main(page).getByRole("heading", { level: 1, name: text("sources.title"), exact: true })).toBeVisible();
  await expect(main(page).getByText(text("common.disclaimer"), { exact: true })).toBeVisible();
  const table = main(page).getByRole("table", { name: text("sources.caption") });
  for (const k of ["cite", "locator", "usedby", "link"] as const) await expect(table.getByRole("columnheader", { name: text(`sources.col.${k}`), exact: true })).toBeVisible();
  await expect(rows(page)).toHaveCount(SOURCES.length);
  for (const [i, s] of SOURCES.entries()) {
    const row = rows(page).nth(i);
    await expect(row.locator("cite")).toHaveText(s.cite);
    await expect(row.locator("[data-locator]")).toHaveText(s.locator);
    const link = row.getByRole("link", { name: s.url });
    await expect(link).toHaveAttribute("href", s.url);
    await expect(link).toHaveAttribute("target", "_blank");
  }
});

test("sources.ideal: used-by lists the claims that cite each source, linked to their pages", async ({ page }) => {
  await go(page);
  let any = 0;
  for (const [i, s] of SOURCES.entries()) {
    const ids = usedBy(s);
    const used = rows(page).nth(i).locator("[data-usedby]");
    await expect(used.locator("a")).toHaveCount(ids.length);
    for (const area of areas(s)) await expect(used).toContainText(area);
    for (const id of ids) await expect(used.getByRole("link", { name: id, exact: true })).toHaveAttribute("href", `/claims/${id}/`);
    if (ids.length === 0 && areas(s).length === 0) await expect(used).toHaveText(text("sources.usedby.none"));
    any += ids.length;
  }
  expect(any, "the toy snapshot has claims that cite sources").toBeGreaterThan(0);
  expect(SOURCES.some((s) => areas(s).length > 0), "some source backs the ODD matrix or the VRU block").toBe(true);
  await expect(main(page).getByText(text("sources.usedby.none"))).toHaveCount(SOURCES.filter((s) => usedBy(s).length === 0 && areas(s).length === 0).length);
});

test("sources.ideal: the secondary tag and its note appear exactly when the snapshot marks a source secondary", async ({ page }) => {
  await go(page);
  const n = SOURCES.filter((s) => s.secondary).length;
  await expect(main(page).locator(".tag")).toHaveCount(n);
  await expect(main(page).getByText(text("sources.note.secondary"), { exact: true })).toHaveCount(n ? 1 : 0);
});

test("sources.ideal: at 375 each source is a group of labelled lines, not a scrolled table", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await go(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "no sideways scroll at 375").toBe(true);
  await expect(main(page).locator(".scroll")).toHaveCount(0);
  // the caption is a line or two across the page, not one letter per line (it once collapsed to the width of one cell)
  const cap = main(page).locator("#sources-cap");
  await expect(cap).toBeVisible();
  const b = await box(cap);
  const line = await cap.evaluate((c) => parseFloat(getComputedStyle(c).lineHeight) || parseFloat(getComputedStyle(c).fontSize) * 1.5);
  expect(b.height, "caption height").toBeLessThan(line * 3);
  expect(b.width, "caption width").toBeGreaterThan(200);
  // the used-by ids do not break at their hyphens
  const ids = await main(page).locator(".uid").evaluateAll((els) => els.filter((e) => e.getClientRects().length > 1).map((e) => e.textContent));
  expect(ids).toEqual([]);
  const first = rows(page).first();
  await expect(first).toBeVisible();
  // the column labels come back as text before each value
  const labels = await first.locator("td").evaluateAll((tds) => tds.map((td) => getComputedStyle(td, "::before").content));
  for (const k of ["cite", "locator", "usedby", "link"] as const) expect(labels.join(" ")).toContain(text(`sources.col.${k}`));
});

test("sources.empty: the inputs-did-not-load sentence with Reload, and no table", async ({ page }) => {
  await go(page, "empty");
  const root = cell(page, "empty");
  await expect(root.getByText(text("sources.empty"), { exact: true })).toBeVisible();
  await expect(root.getByRole("button", { name: "Reload" })).toBeVisible();
  await expect(root.getByRole("table")).toHaveCount(0);
});

test("sources.loading: the loading mark and its sentence", async ({ page }) => {
  await go(page, "loading");
  const root = cell(page, "loading");
  await expect(root.getByRole("status").filter({ hasText: text("common.loading") })).toBeVisible();
  await expect(root.locator('[data-mark="loading"]').first()).toBeVisible();
});

test("sources.error-network: its own sentence with Reload, the nav stays usable", async ({ page }) => {
  await go(page, "error-network");
  const root = cell(page, "error-network");
  await expect(root.getByRole("alert").filter({ hasText: text("sources.error.network") })).toBeVisible();
  await expect(root.getByRole("button", { name: "Reload" })).toBeVisible();
});

test("sources.signed-out: the normal render, no cookie, no sign-in prompt, no request beyond the site's own files", async ({ page, context, baseURL }) => {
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

test("sources.partial: a source without a locator keeps its citation and URL and reads Not given", async ({ page }) => {
  await go(page, "partial");
  const root = cell(page, "partial");
  await expect(root.getByText(text("state.sources.partial"), { exact: true })).toBeVisible();
  await expect(rows(page)).toHaveCount(SOURCES.length);
  const missing = rows(page).filter({ has: page.locator("td[data-locator]", { hasText: text("sources.notgiven") }) });
  await expect(missing).toHaveCount(1);
  await expect(missing.locator("cite")).not.toHaveText("");
  await expect(missing.getByRole("link")).toHaveAttribute("href", /^https:\/\//);
});

test("sources.error-validation: N/A (no input fields): the ideal page, no cell of its own", async ({ page }) => {
  await go(page, "error-validation");
  await expect(cell(page, "ideal")).toBeVisible();
  await expect(cell(page, "error-validation")).toHaveCount(0);
  await expect(main(page).locator("input, select, textarea")).toHaveCount(0);
});

test("sources.permission-denied: N/A (every role may read): the ideal page, no cell of its own", async ({ page }) => {
  await go(page, "permission-denied");
  await expect(cell(page, "ideal")).toBeVisible();
  await expect(cell(page, "permission-denied")).toHaveCount(0);
});

test("sources.offline: the banner with the waiting mark, and the loaded page stays readable", async ({ page, context }) => {
  await go(page, "offline");
  const root = cell(page, "offline");
  await expect(root.locator(".offline").getByText(text("common.offline"), { exact: true })).toBeVisible();
  await expect(root.locator('.offline [data-mark="waiting"]')).toBeVisible();
  await context.setOffline(true);
  await expect(root.getByRole("heading", { level: 1, name: text("sources.title") })).toBeVisible();
  await expect(rows(page)).toHaveCount(SOURCES.length);
  await context.setOffline(false);
});

test("sources.extreme-content: long titles and URLs wrap with break-all on the URL, no sideways scroll at 320", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await go(page, "extreme-content");
  const root = cell(page, "extreme-content");
  await expect(root.getByTestId("extreme")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "no sideways scroll at 320").toBe(true);
  expect(await rows(page).first().locator(".surl a.lnk").evaluate((a) => getComputedStyle(a).wordBreak)).toBe("break-all");
});

test("sources.prerendered: the static HTML holds every citation, locator and URL without running scripts", async ({ browser, baseURL }) => {
  const html = readFileSync(join(process.cwd(), "out/sources/index.html"), "utf8").replace(/<script[\s\S]*?<\/script>/g, "");
  const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  for (const s of SOURCES) for (const t of [s.cite, s.locator, s.url]) expect(html, t).toContain(esc(t));
  expect(html).toContain(text("sources.title"));
  const ctx = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto("/sources/");
  await expect(rows(page)).toHaveCount(SOURCES.length);
  await ctx.close();
});
