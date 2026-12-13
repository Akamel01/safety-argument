// T076 (S3, FR-028, FR-013, SC-003): the home screen, one test per cell of docs/ui/05-screens/matrix.csv, named by its id.
// Needs the `?state=` switch, so run it against `npm run build:proto`, with web/public/snapshot.json built from tests/fixtures/toy-results.json.
// Expected numbers are recomputed here from the snapshot files, never typed in.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { copy } from "../../copy";
import { fill } from "../../lib/fill";

type El = { id: string; type: string; undeveloped: boolean; supportedBy?: string[] };
type Snap = {
  meta: { run_id: string | null };
  elements: El[];
  claims: Record<string, { status: string; undeveloped?: true; leaf?: { results?: Record<string, unknown> } }>;
};
const read = (p: string): Snap => JSON.parse(readFileSync(join(process.cwd(), p), "utf8"));
const IDEAL = read("data/snapshot.json");
const EMPTY = read("../tests/fixtures/snapshot.empty.json");
const PARTIAL = read("../tests/fixtures/snapshot.partial.json");

const word = (s: string) => s[0].toUpperCase() + s.slice(1);
const text = (key: keyof typeof copy) => copy[key].text;

// the facts a snapshot gives the home screen, worked out again from first principles
function facts(s: Snap) {
  const els = new Map(s.elements.map((e) => [e.id, e]));
  const get = (id: string): El => {
    const e = els.get(id);
    if (!e) throw new Error(`${id} is not an element`); // a fixture with a dangling link is a bug
    return e;
  };
  const child = new Set(s.elements.flatMap((e) => e.supportedBy ?? []));
  const root = s.elements.find((e) => !child.has(e.id))!;
  const strategy = get(root.supportedBy![0]);
  const branches = strategy.supportedBy!.map(get);
  const undev = (e: El): boolean => e.undeveloped || s.claims[e.id]?.undeveloped === true; // the snapshot's flag, as the page reads it
  const leaves = (e: El): El[] => {
    const kids = (e.supportedBy ?? []).map(get).flatMap((k) => (k.type === "strategy" ? (k.supportedBy ?? []).map(get) : [k]));
    const claims = kids.filter((k) => k.type === "claim");
    return claims.length ? claims.flatMap(leaves) : e.type === "claim" ? [e] : [];
  };
  const developed = branches.filter((b) => !undev(b));
  const rows = developed.flatMap(leaves);
  const withResults = rows.filter((r) => !undev(r) && s.claims[r.id]?.leaf?.results);
  const hasRun = s.meta.run_id !== null;
  const n = (st: string) => withResults.filter((r) => s.claims[r.id].status === st).length;
  return {
    root,
    branches,
    undeveloped: branches.filter(undev),
    rows,
    missing: rows.filter((r) => !undev(r) && !s.claims[r.id]?.leaf?.results).length, // developed claims with no results (an undeveloped one is not "missing")
    unavailable: rows.length - withResults.length, // rows that read Not available in this run
    topLine: fill(text("home.topclaim"), { status: hasRun ? word(s.claims[root.id].status) : text("common.status.norun"), undeveloped_count: branches.filter(undev).length, branch_count: branches.length }),
    resultsLine: fill(text("home.results"), { supported_count: n("supported"), claim_count: rows.length, unsupported_count: n("unsupported"), defeated_count: n("defeated") }),
  };
}
const F = facts(IDEAL);

const main = (page: Page) => page.locator("main");
const cell = (page: Page, state: string) => page.locator(`[data-cell="home.${state}"]`);
const go = (page: Page, state?: string) => page.goto(state ? `/?state=${state}` : "/");

async function onFirstScreen(page: Page, locators: ReturnType<Page["locator"]>[]) {
  const nav = page.getByRole("navigation", { name: "Main (phone)", exact: true });
  const usable = page.viewportSize()!.height - ((await nav.isVisible()) ? ((await nav.boundingBox())?.height ?? 0) : 0);
  for (const el of locators) {
    await expect(el).toBeVisible();
    const box = (await el.boundingBox())!;
    expect(box.y + box.height, await el.innerText()).toBeLessThanOrEqual(usable);
  }
}

test("home.ideal: the four first-viewport items and the button, at 375x667 and 1280x800", async ({ page }) => {
  expect(F.branches).toHaveLength(4);
  expect(F.rows.length).toBeGreaterThan(0);
  for (const [width, height] of [[375, 667], [1280, 800]]) {
    await page.setViewportSize({ width, height });
    await go(page);
    await expect(cell(page, "ideal")).toBeVisible();
    await onFirstScreen(page, [
      main(page).getByRole("heading", { level: 1, name: text("home.title") }),
      main(page).getByText(text("home.what"), { exact: true }),
      main(page).getByText(F.topLine, { exact: true }),
      main(page).getByText(F.resultsLine, { exact: true }),
      main(page).getByText(text("common.disclaimer"), { exact: true }),
      main(page).getByRole("link", { name: text("home.cta"), exact: true }),
    ]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `no sideways scroll at ${width}`).toBe(true);
  }
});

test("home.ideal: numbers come from the snapshot, the run id is shown, the outline has the top claim, strategy and four branches, nothing is marked as a fixture", async ({ page }) => {
  await go(page);
  await expect(main(page).getByText(fill(text("home.runid"), { run_id: IDEAL.meta.run_id! }), { exact: true })).toBeVisible();
  await expect(main(page).getByRole("link", { name: text("home.cta"), exact: true })).toHaveAttribute("href", "/argument/");
  const outline = main(page).getByRole("region", { name: text("home.outline.title") });
  await expect(outline.getByRole("heading", { level: 2, name: text("home.outline.title") })).toBeVisible();
  const ids = [F.root.id, ...F.branches.map((b) => b.id)];
  for (const id of ids) await expect(outline.locator(`[data-claim-id="${id}"]`)).toHaveCount(1);
  await expect(outline.locator("[data-claim-id]").first()).toHaveAttribute("data-claim-id", F.root.id);
  await expect(outline.getByText(text("common.status.undeveloped"), { exact: true })).toHaveCount(F.undeveloped.length);
  // the developed branch is open: one DataRow per claim, each linking to its claim page
  const rows = outline.locator(".drow");
  await expect(rows).toHaveCount(F.rows.length);
  for (const id of ids) await expect(outline.locator(`[data-claim-id="${id}"]`)).toHaveAttribute("href", `/argument/?claim=${id}`);
  for (const r of F.rows) await expect(outline.getByRole("link", { name: r.id, exact: true })).toHaveAttribute("href", `/claims/${r.id}/`);
  await expect(outline.getByText(text("home.outline.unit"), { exact: true })).toBeVisible();
  await expect(outline.locator(".drow-cells dt").filter({ hasText: text("data.col.miles") })).toHaveCount(F.rows.length);
  await expect(page.locator(".fx")).toHaveCount(0);
  await expect(main(page).getByText(text("data.unavailable"))).toHaveCount(0);
  // the toggle is a button with aria-expanded
  const toggle = outline.getByRole("button", { name: /Supporting elements of/ }).first();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
});

test("home.empty: structure without results, no numbers, Open the argument remains", async ({ page }) => {
  const e = facts(EMPTY);
  await go(page, "empty");
  await expect(cell(page, "empty")).toBeVisible();
  await expect(main(page).getByText(text("home.empty"), { exact: true })).toBeVisible();
  await expect(main(page).getByText(/Developed branch:/)).toHaveCount(0);
  await expect(main(page).getByText(/Published run/)).toHaveCount(0);
  await expect(main(page).getByRole("link", { name: text("home.cta"), exact: true }).first()).toBeVisible();
  for (const b of e.branches) await expect(main(page).locator(`[data-claim-id="${b.id}"]`)).toHaveCount(1);
  // no run: the structure only. No rows, no numbers, and "No run yet" where a status would be
  await expect(main(page).locator(".drow")).toHaveCount(0);
  await expect(main(page).getByText(text("data.unavailable"))).toHaveCount(0);
  await expect(main(page).getByText(e.topLine, { exact: true })).toBeVisible();
  await expect(main(page).locator(".claim-badge").filter({ hasText: text("common.status.norun") })).toHaveCount(1 + e.branches.length - e.undeveloped.length);
});

test("home.loading: the loading mark and its sentence", async ({ page }) => {
  await go(page, "loading");
  const root = cell(page, "loading");
  await expect(root).toBeVisible();
  await expect(root.getByRole("status").filter({ hasText: text("common.loading") })).toBeVisible();
  await expect(root.locator('[data-mark="loading"]').first()).toBeVisible();
});

test("home.error-network: ErrorState with Reload, the nav stays usable", async ({ page }) => {
  await go(page, "error-network");
  const root = cell(page, "error-network");
  await expect(root.getByRole("alert").filter({ hasText: text("common.error.network") })).toBeVisible();
  await expect(root.getByRole("button", { name: "Reload" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main", exact: true }).or(page.getByRole("navigation", { name: "Main (phone)", exact: true })).first()).toBeVisible();
});

test("home.signed-out: the normal render, no cookie, no sign-in prompt, no request beyond the site's own files", async ({ page, context, baseURL }) => {
  const calls: string[] = [];
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (u.origin !== new URL(baseURL!).origin || u.pathname.startsWith("/api")) calls.push(r.url());
  });
  await go(page);
  await expect(cell(page, "ideal")).toBeVisible();
  await expect(main(page).getByText(F.topLine, { exact: true })).toBeVisible();
  expect(await context.cookies()).toEqual([]);
  await expect(page.getByText(/sign-in|sign in/i)).toHaveCount(0);
  expect(calls).toEqual([]);
});

test("home.partial: a claim without results reads Not available in this run, and the results line counts only claims with results", async ({ page }) => {
  const p = facts(PARTIAL);
  expect(p.missing).toBe(1);
  expect(p.unavailable).toBeGreaterThan(p.missing); // the partial fixture also has an undeveloped leaf with no results
  await go(page, "partial");
  const root = cell(page, "partial");
  await expect(root.getByText(text("state.home.partial"), { exact: true })).toBeVisible();
  await expect(root.getByText(p.resultsLine, { exact: true })).toBeVisible();
  await expect(root.locator(".drow").filter({ hasText: text("data.unavailable") })).toHaveCount(p.unavailable);
  await expect(root.locator(".drow").filter({ hasNotText: text("data.unavailable") })).toHaveCount(p.rows.length - p.unavailable);
});

test("home.error-validation: N/A (no input fields): the ideal page, no cell of its own", async ({ page }) => {
  await go(page, "error-validation");
  await expect(cell(page, "ideal")).toBeVisible();
  await expect(cell(page, "error-validation")).toHaveCount(0);
  await expect(main(page).locator("input, select, textarea")).toHaveCount(0);
});

test("home.permission-denied: N/A (every role may read): the ideal page, no cell of its own", async ({ page }) => {
  await go(page, "permission-denied");
  await expect(cell(page, "ideal")).toBeVisible();
  await expect(cell(page, "permission-denied")).toHaveCount(0);
  await expect(page.getByRole("alert").filter({ hasText: text("owner.denied") })).toHaveCount(0);
});

test("home.offline: the banner with the waiting mark, and the loaded page stays readable", async ({ page, context }) => {
  await go(page, "offline");
  const root = cell(page, "offline");
  await expect(root.locator(".offline").getByText(text("common.offline"), { exact: true })).toBeVisible();
  await expect(root.locator('.offline [data-mark="waiting"]')).toBeVisible();
  await expect(root.getByText(F.topLine, { exact: true })).toBeVisible();
  await context.setOffline(true);
  await expect(root.getByRole("heading", { level: 1, name: text("home.title") })).toBeVisible();
  await expect(root.getByText(F.resultsLine, { exact: true })).toBeVisible();
  await context.setOffline(false);
});

test("home.extreme-content: long content wraps at 320, ids are never truncated", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await go(page, "extreme-content");
  const root = cell(page, "extreme-content");
  await expect(root.getByTestId("extreme")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "no sideways scroll at 320").toBe(true);
  const ids = root.locator("[data-claim-id], .drow-label a");
  expect(await ids.count()).toBeGreaterThan(0);
  const clipped = await ids.evaluateAll((els) => els.filter((e) => getComputedStyle(e).textOverflow === "ellipsis" || e.getBoundingClientRect().right > window.innerWidth).map((e) => e.textContent));
  expect(clipped).toEqual([]);
});

// the blocker: the plain and the proto build both prerender the whole home page into out/index.html (no client-only bail-out)
test("home.prerendered: out/index.html holds the title, the top-claim line, the results line and the outline without running scripts", async ({ browser, baseURL }) => {
  const html = readFileSync(join(process.cwd(), "out/index.html"), "utf8").replace(/<script[\s\S]*?<\/script>/g, "");
  for (const t of [text("home.title"), F.topLine, F.resultsLine, text("home.outline.title"), F.root.id]) expect(html, t).toContain(t);
  const ctx = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto("/");
  await expect(main(page).getByText(F.topLine, { exact: true })).toBeVisible();
  await expect(main(page).locator(".drow")).toHaveCount(F.rows.length);
  await ctx.close();
});
