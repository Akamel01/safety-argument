// T102 (S3, FR-033, FR-011, SC-003): the argument screen (CAE view), one test per cell of docs/ui/05-screens/matrix.csv, named by its id.
// Needs the `?state=` switch, so run it against `npm run build:proto`, with web/public/snapshot.json built from tests/fixtures/toy-results.json.
// Expected ids, element types and block types are read from the snapshot file here, never typed in.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { copy } from "../../copy";
import { fill } from "../../lib/fill";

type El = { id: string; type: string; text: string; "x-cae-block"?: string };
const SNAP: { elements: El[] } = JSON.parse(readFileSync(join(process.cwd(), "data/snapshot.json"), "utf8"));
const CLAIMS = SNAP.elements.filter((e) => e.type === "claim");
const STRATEGIES = SNAP.elements.filter((e) => e.type === "strategy");
const DEV = CLAIMS[CLAIMS.length - 1];

const text = (key: keyof typeof copy) => copy[key].text;
const main = (page: Page) => page.locator("main");
const cell = (page: Page, state: string) => page.locator(`[data-cell="argument-cae.${state}"]`);
const go = (page: Page, query = "") => page.goto(`/argument/cae/${query}`);
const link = (page: Page, id: string) => main(page).locator(`.tree a[data-claim-id="${id}"]`);
const prompt = (page: Page) => main(page).getByText(text("argument.empty.selection"), { exact: true });
const tag = (block: string) => fill(text("argument.cae.blocktype"), { block_type: block });
const nodeOf = (page: Page, el: El) => main(page).locator(".tree .node").filter({ hasText: el.text }).first();

test("argument-cae.ideal: the same claim ids as the snapshot, every strategy with its block type, CAE labels, CAE view selected", async ({ page }) => {
  expect(STRATEGIES.length).toBeGreaterThan(0);
  await go(page);
  await expect(cell(page, "ideal")).toBeVisible();
  const sw = main(page).getByRole("navigation", { name: text("argview.nav") });
  await expect(sw.getByRole("link", { name: text("argument.switch.cae"), exact: true })).toHaveAttribute("aria-current", "page");
  await expect(sw.getByRole("link", { name: text("argument.switch.gsn"), exact: true })).toHaveAttribute("href", "/argument/");
  await expect(main(page).getByRole("region", { name: text("argview.outline.cae") })).toBeVisible();
  const ids = await main(page).locator(".tree a[data-claim-id]").evaluateAll((as) => as.map((a) => a.getAttribute("data-claim-id")));
  expect([...ids].sort()).toEqual(CLAIMS.map((c) => c.id).sort());
  for (const s of STRATEGIES) {
    expect(s["x-cae-block"], `${s.id} has a block type in the snapshot`).toBeTruthy();
    const n = nodeOf(page, s);
    await expect(n.locator(".t")).toHaveText(text("argview.type.cae.strategy"));
    await expect(n.locator(".tag")).toHaveText(tag(s["x-cae-block"]!));
  }
  await expect(main(page).getByText(text("state.argument-cae.partial"))).toHaveCount(0);
  await expect(main(page).getByText(text("argument.cae.unset"))).toHaveCount(0);
});

test("argument-cae.ideal: a selected claim stays selected, with its panel, and in view", async ({ page }) => {
  await go(page, `?claim=${DEV.id}`);
  await expect(link(page, DEV.id)).toHaveAttribute("aria-current", "true");
  await expect(link(page, DEV.id)).toBeInViewport();
  await expect(main(page).locator("[data-panel]").getByRole("heading", { level: 2 })).toContainText(DEV.id);
  await main(page).getByRole("navigation", { name: text("argview.nav") }).getByRole("link", { name: text("argument.switch.gsn"), exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/argument/\\?claim=${DEV.id}$`));
});

test("argument-cae.empty: no claim selected, the panel shows the prompt", async ({ page }) => {
  await go(page, "?state=empty");
  await expect(cell(page, "empty")).toBeVisible();
  await expect(prompt(page)).toBeVisible();
  await expect(main(page).locator(".tree a[aria-current=true]")).toHaveCount(0);
});

test("argument-cae.loading: the loading mark and its sentence", async ({ page }) => {
  await go(page, "?state=loading");
  const root = cell(page, "loading");
  await expect(root.getByRole("status").filter({ hasText: text("common.loading") })).toBeVisible();
  await expect(root.locator('[data-mark="loading"]').first()).toBeVisible();
});

test("argument-cae.error-network: ErrorState with Reload, the nav stays usable", async ({ page }) => {
  await go(page, "?state=error-network");
  const root = cell(page, "error-network");
  await expect(root.getByRole("alert").filter({ hasText: text("common.error.network") })).toBeVisible();
  await expect(root.getByRole("button", { name: "Reload" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main", exact: true }).or(page.getByRole("navigation", { name: "Main (phone)", exact: true })).first()).toBeVisible();
});

test("argument-cae.signed-out: the normal render, no cookie, no sign-in prompt, no request beyond the site's own files", async ({ page, context, baseURL }) => {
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

test("argument-cae.partial: a strategy without a block type reads 'not set' and the notice shows; the others keep theirs", async ({ page }) => {
  await go(page, "?state=partial");
  const root = cell(page, "partial");
  await expect(root.getByText(text("state.argument-cae.partial"), { exact: true })).toBeVisible();
  await expect(root.locator(".tree .tag").filter({ hasText: text("argument.cae.unset") })).toHaveCount(1);
  await expect(root.locator(".tree .tag")).toHaveCount(STRATEGIES.length); // every strategy has a tag, set or not
  for (const c of CLAIMS) await expect(root.locator(`.tree a[data-claim-id="${c.id}"]`)).toHaveCount(1);
});

test("argument-cae.error-validation: an unknown ?claim= is ignored, nothing selected, no error", async ({ page }) => {
  await go(page, "?state=error-validation&claim=G-not-a-claim");
  await expect(cell(page, "error-validation")).toBeVisible();
  await expect(main(page).locator(".tree a[aria-current=true]")).toHaveCount(0);
  await expect(prompt(page)).toBeVisible();
  await expect(main(page).getByRole("alert")).toHaveCount(0);
});

test("argument-cae.permission-denied: N/A (every role may read): the ideal page, no cell of its own", async ({ page }) => {
  await go(page, "?state=permission-denied");
  await expect(cell(page, "ideal")).toBeVisible();
  await expect(cell(page, "permission-denied")).toHaveCount(0);
  await expect(page.getByRole("alert").filter({ hasText: text("owner.denied") })).toHaveCount(0);
});

test("argument-cae.offline: the banner with the waiting mark, and the loaded page stays readable", async ({ page, context }) => {
  await go(page, "?state=offline");
  const root = cell(page, "offline");
  await expect(root.locator(".offline").getByText(text("common.offline"), { exact: true })).toBeVisible();
  await expect(root.locator('.offline [data-mark="waiting"]')).toBeVisible();
  await context.setOffline(true);
  await expect(root.getByRole("heading", { level: 1, name: text("argument.title") })).toBeVisible();
  await expect(root.locator(`.tree a[data-claim-id="${CLAIMS[0].id}"]`)).toBeVisible();
  await context.setOffline(false);
});

test("argument-cae.extreme-content: long content wraps at 320, ids are never truncated, tags stay inside the page", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await go(page, "?state=extreme-content");
  const root = cell(page, "extreme-content");
  await expect(root.getByTestId("extreme")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "no sideways scroll at 320").toBe(true);
  const ids = root.locator("[data-claim-id] .id");
  expect(await ids.count()).toBe(CLAIMS.length);
  const clipped = await root.locator(".tree .tag").evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().right > window.innerWidth).map((e) => e.textContent));
  expect(clipped).toEqual([]);
});

// the page is prerendered whole: out/argument/cae/index.html holds the claims and every block type without running scripts
test("argument-cae.prerendered: the static HTML holds every claim id and every strategy's block type", async () => {
  const html = readFileSync(join(process.cwd(), "out/argument/cae/index.html"), "utf8").replace(/<script[\s\S]*?<\/script>/g, "");
  for (const t of [text("argument.title"), text("argument.empty.selection"), ...CLAIMS.map((c) => c.id), ...STRATEGIES.map((s) => tag(s["x-cae-block"]!))]) expect(html, t).toContain(t);
  expect(html).not.toContain(text("argument.cae.unset"));
});
