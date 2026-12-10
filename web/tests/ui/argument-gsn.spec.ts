// T079 (S3, FR-029, FR-008, SC-003): the argument screen (GSN view), one test per cell of docs/ui/05-screens/matrix.csv, named by its id.
// Needs the `?state=` switch, so run it against `npm run build:proto`, with web/public/snapshot.json built from tests/fixtures/toy-results.json.
// Expected ids and statuses are read from the snapshot files here, never typed in.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { copy } from "../../copy";

type El = { id: string; type: string; undeveloped: boolean; supportedBy?: string[]; inContextOf?: string[] };
type Snap = { meta: { run_id: string | null }; elements: El[]; claims: Record<string, { status: string }> };
const read = (p: string): Snap => JSON.parse(readFileSync(join(process.cwd(), p), "utf8"));
const IDEAL = read("data/snapshot.json");
const EMPTY = read("../tests/fixtures/snapshot.empty.json");

const text = (key: keyof typeof copy) => copy[key].text;
const claims = (s: Snap) => s.elements.filter((e) => e.type === "claim");
const CLAIMS = claims(IDEAL);
const UNDEV = CLAIMS.filter((c) => c.undeveloped);
const DEV = CLAIMS.find((c) => (c.supportedBy ?? []).some((i) => IDEAL.elements.find((e) => e.id === i)!.type === "evidence"))!; // a leaf with evidence

const main = (page: Page) => page.locator("main");
const cell = (page: Page, state: string) => page.locator(`[data-cell="argument-gsn.${state}"]`);
const go = (page: Page, query = "") => page.goto(`/argument/${query}`);
const link = (page: Page, id: string) => main(page).locator(`.tree a[data-claim-id="${id}"]`);
const prompt = (page: Page) => main(page).getByText(text("argument.empty.selection"), { exact: true });

test("argument-gsn.ideal: title, view switch, legend, every claim with a status word, undeveloped branches marked", async ({ page }) => {
  expect(CLAIMS.length).toBeGreaterThan(4);
  expect(UNDEV.length).toBeGreaterThan(0);
  await go(page);
  await expect(cell(page, "ideal")).toBeVisible();
  await expect(main(page).getByRole("heading", { level: 1, name: text("argument.title"), exact: true })).toBeVisible();
  const sw = main(page).getByRole("navigation", { name: text("argview.nav") });
  await expect(sw.getByRole("link", { name: text("argument.switch.gsn"), exact: true })).toHaveAttribute("aria-current", "page");
  await expect(sw.getByRole("link", { name: text("argument.switch.cae"), exact: true })).toHaveAttribute("href", "/argument/cae/");
  await expect(main(page).getByText(text("argument.legend.undeveloped"), { exact: true })).toBeVisible();
  for (const c of CLAIMS) {
    await expect(link(page, c.id)).toHaveCount(1);
    await expect(link(page, c.id).locator("xpath=ancestor::div[contains(@class,'node')][1]").locator(".claim-badge")).toHaveCount(1);
  }
  // undeveloped: the word (and the icon, inside the badge) on every undeveloped claim
  const und = main(page).locator(".tree .node.und");
  await expect(und.locator(".claim-badge").filter({ hasText: text("common.status.undeveloped") })).toHaveCount(await und.count());
  expect(await und.count()).toBeGreaterThanOrEqual(UNDEV.length);
  await expect(main(page).getByText(text("state.argument-gsn.partial"))).toHaveCount(0);
});

test("argument-gsn.ideal: selecting a claim fills the panel with a claim-page link; beside at 1280, below at 375", async ({ page }) => {
  for (const [width, height, beside] of [[1280, 800, true], [375, 812, false]] as const) {
    await page.setViewportSize({ width, height });
    await go(page);
    await link(page, DEV.id).click();
    await expect(page).toHaveURL(new RegExp(`[?&]claim=${DEV.id}(&|$)`));
    await expect(link(page, DEV.id)).toHaveAttribute("aria-current", "true");
    const panel = main(page).locator("[data-panel]");
    await expect(panel.getByRole("heading", { level: 2 })).toContainText(DEV.id);
    await expect(panel.getByRole("heading", { level: 2 })).toBeFocused();
    await expect(panel.getByRole("link", { name: text("argview.panel.claimpage"), exact: true })).toHaveAttribute("href", `/claims/${DEV.id}/`);
    const t = (await main(page).locator(".tree").first().boundingBox())!;
    const p = (await panel.boundingBox())!;
    if (beside) expect(p.x, "panel to the right of the tree").toBeGreaterThanOrEqual(t.x + t.width - 1);
    else expect(p.y, "panel below the tree").toBeGreaterThanOrEqual(t.y + t.height - 1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `no sideways scroll at ${width}`).toBe(true);
  }
});

test("argument-gsn.empty: no claim selected, the panel shows the prompt, the tree is usable", async ({ page }) => {
  await go(page, "?state=empty");
  await expect(cell(page, "empty")).toBeVisible();
  await expect(prompt(page)).toBeVisible();
  await expect(main(page).locator(".tree a[aria-current=true]")).toHaveCount(0);
  await link(page, DEV.id).click();
  await expect(prompt(page)).toHaveCount(0);
});

test("argument-gsn.loading: the loading mark and its sentence", async ({ page }) => {
  await go(page, "?state=loading");
  const root = cell(page, "loading");
  await expect(root.getByRole("status").filter({ hasText: text("common.loading") })).toBeVisible();
  await expect(root.locator('[data-mark="loading"]').first()).toBeVisible();
});

test("argument-gsn.error-network: ErrorState with Reload, the nav stays usable", async ({ page }) => {
  await go(page, "?state=error-network");
  const root = cell(page, "error-network");
  await expect(root.getByRole("alert").filter({ hasText: text("common.error.network") })).toBeVisible();
  await expect(root.getByRole("button", { name: "Reload" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main", exact: true }).or(page.getByRole("navigation", { name: "Main (phone)", exact: true })).first()).toBeVisible();
});

test("argument-gsn.signed-out: the normal render, no cookie, no sign-in prompt, no request beyond the site's own files", async ({ page, context, baseURL }) => {
  const calls: string[] = [];
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (u.origin !== new URL(baseURL!).origin || u.pathname.startsWith("/api")) calls.push(r.url());
  });
  await go(page);
  await expect(cell(page, "ideal")).toBeVisible();
  await expect(link(page, CLAIMS[0].id)).toBeVisible();
  expect(await context.cookies()).toEqual([]);
  await expect(page.getByText(/sign-in|sign in/i)).toHaveCount(0);
  expect(calls).toEqual([]);
});

test("argument-gsn.partial: a snapshot with no run shows the structure, the no-run notice and no results in the panel", async ({ page }) => {
  expect(EMPTY.meta.run_id).toBeNull();
  await go(page, "?state=partial");
  const root = cell(page, "partial");
  await expect(root.getByText(text("state.argument-gsn.partial"), { exact: true })).toBeVisible();
  for (const c of claims(EMPTY)) await expect(root.locator(`.tree a[data-claim-id="${c.id}"]`)).toHaveCount(1);
  await expect(root.locator(".tree .claim-badge").filter({ hasText: text("common.status.norun") }).first()).toBeVisible();
  const open = claims(EMPTY).find((c) => !c.undeveloped && (c.supportedBy ?? []).length === 0)!;
  await root.locator(`.tree a[data-claim-id="${open.id}"]`).click();
  await expect(root.locator("[data-panel] table")).toHaveCount(0);
});

test("argument-gsn.error-validation: an unknown ?claim= is ignored, nothing selected, no error", async ({ page }) => {
  await go(page, "?state=error-validation&claim=G-not-a-claim");
  await expect(cell(page, "error-validation")).toBeVisible();
  await expect(main(page).locator(".tree a[aria-current=true]")).toHaveCount(0);
  await expect(prompt(page)).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("argument-gsn.permission-denied: N/A (every role may read): the ideal page, no cell of its own", async ({ page }) => {
  await go(page, "?state=permission-denied");
  await expect(cell(page, "ideal")).toBeVisible();
  await expect(cell(page, "permission-denied")).toHaveCount(0);
  await expect(page.getByRole("alert").filter({ hasText: text("owner.denied") })).toHaveCount(0);
});

test("argument-gsn.offline: the banner with the waiting mark, and the loaded page stays readable", async ({ page, context }) => {
  await go(page, "?state=offline");
  const root = cell(page, "offline");
  await expect(root.locator(".offline").getByText(text("common.offline"), { exact: true })).toBeVisible();
  await expect(root.locator('.offline [data-mark="waiting"]')).toBeVisible();
  await context.setOffline(true);
  await expect(root.getByRole("heading", { level: 1, name: text("argument.title") })).toBeVisible();
  await expect(root.locator(`.tree a[data-claim-id="${CLAIMS[0].id}"]`)).toBeVisible();
  await context.setOffline(false);
});

test("argument-gsn.extreme-content: long content wraps at 320, ids are never truncated", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await go(page, "?state=extreme-content");
  const root = cell(page, "extreme-content");
  await expect(root.getByTestId("extreme")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "no sideways scroll at 320").toBe(true);
  const ids = root.locator("[data-claim-id] .id");
  expect(await ids.count()).toBe(CLAIMS.length);
  const clipped = await ids.evaluateAll((els) => els.filter((e) => getComputedStyle(e).textOverflow === "ellipsis" || e.getBoundingClientRect().right > window.innerWidth).map((e) => e.textContent));
  expect(clipped).toEqual([]);
});

// the page is prerendered whole: out/argument/index.html holds the title, legend, switch, every claim id and the prompt without running scripts
test("argument-gsn.prerendered: the static HTML holds the title, legend, every claim and the panel prompt", async ({ browser, baseURL }) => {
  const html = readFileSync(join(process.cwd(), "out/argument/index.html"), "utf8").replace(/<script[\s\S]*?<\/script>/g, "");
  for (const t of [text("argument.title"), text("argument.legend.undeveloped"), text("argument.switch.cae"), text("argument.empty.selection"), ...CLAIMS.map((c) => c.id)]) expect(html, t).toContain(t);
  const ctx = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await go(page);
  await expect(main(page).locator(".tree a[data-claim-id]")).toHaveCount(CLAIMS.length);
  await expect(prompt(page)).toBeVisible();
  await ctx.close();
});
