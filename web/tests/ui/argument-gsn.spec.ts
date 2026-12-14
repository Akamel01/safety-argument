// T079 (S3, FR-029, FR-008, SC-003): the argument screen (GSN view), one test per cell of docs/ui/05-screens/matrix.csv, named by its id.
// Needs the `?state=` switch, so run it against `npm run build:proto`, with web/public/snapshot.json built from tests/fixtures/toy-results.json.
// Expected ids and statuses are read from the snapshot files here, never typed in.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { isUndeveloped, statusOf } from "../../components/argument/model";
import { copy } from "../../copy";
import { box } from "../box";

type El = { id: string; type: string; text: string; undeveloped: boolean; supportedBy?: string[]; inContextOf?: string[] };
type Snap = { meta: { run_id: string | null }; elements: El[]; claims: Record<string, { status: string; undeveloped?: true }> };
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
  const und = main(page).locator(".tree .node:has(a[data-claim-id]) .claim-badge").filter({ hasText: text("common.status.undeveloped") });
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
    const t = (await box(main(page).locator(".tree").first()));
    const p = (await box(panel));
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
  await expect(main(page).getByRole("alert")).toHaveCount(0);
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

// ---- the detail panel reads the snapshot and nothing else ----
const PARTIAL = read("../tests/fixtures/snapshot.partial.json");
const TOP = CLAIMS[0];
type Full = { meta: { params: { threshold: number } }; claims: Record<string, { leaf?: Record<string, { source?: { url: string } }> }> };
const THRESHOLD = (IDEAL as unknown as Full).meta.params.threshold;
const SOURCE_URLS = [...new Set(Object.values((IDEAL as unknown as Full).claims).flatMap((c) => ["events", "miles", "benchmark"].map((k) => c.leaf?.[k]?.source?.url).filter(Boolean)))] as string[];
const panel = (page: Page) => main(page).locator("[data-panel]");

test("argument-gsn.ideal: a leaf claim's panel has its criterion, source links, results and miles", async ({ page }) => {
  expect(SOURCE_URLS.length).toBeGreaterThan(0);
  await go(page, `?claim=${DEV.id}`);
  await expect(panel(page).locator('[data-section="criterion"]')).toContainText(String(THRESHOLD));
  const links = panel(page).locator('[data-section="evidence"] a');
  await expect(links.first()).toBeVisible();
  for (const u of await links.evaluateAll((as) => as.map((a) => a.getAttribute("href")))) expect(SOURCE_URLS).toContain(u);
  await expect(panel(page).locator('[data-section="results"] tbody tr')).not.toHaveCount(0);
  await expect(panel(page).locator('[data-section="miles"]')).toBeVisible();
});

test("argument-gsn.ideal: a claim that is not a leaf lists its supporting claims, shows no criterion, results or miles, and never says it is supported", async ({ page }) => {
  await go(page, `?claim=${TOP.id}`);
  const p = panel(page);
  await expect(p.locator('[data-section="supports"] li')).not.toHaveCount(0);
  for (const s of ["criterion", "evidence", "results", "miles"]) await expect(p.locator(`[data-section="${s}"]`)).toHaveCount(0);
  await expect(p.getByText(text("argview.panel.nomiles"))).toHaveCount(0);
});

test("argument-gsn.ideal: Back to the tree and Escape return focus to the selected node; the jump link shows below 1024 only once a claim is selected", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await go(page);
  await expect(main(page).getByRole("link", { name: text("argview.jump") })).toHaveCount(0);
  await link(page, DEV.id).click();
  await expect(main(page).getByRole("link", { name: text("argview.jump") })).toBeVisible();
  await panel(page).getByRole("button", { name: text("argview.back") }).click();
  await expect(link(page, DEV.id)).toBeFocused();
  await panel(page).getByRole("heading", { level: 2 }).focus();
  await page.keyboard.press("Escape");
  await expect(link(page, DEV.id)).toBeFocused();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(main(page).getByRole("link", { name: text("argview.jump") })).toBeHidden();
});

test("argument-gsn.ideal: every element flagged undeveloped, strategies included, carries the word; branch claims carry m|n", async ({ page }) => {
  await go(page);
  for (const e of IDEAL.elements.filter((x) => x.undeveloped)) {
    await expect(main(page).locator(".tree .node").filter({ hasText: e.text }).first().locator(".claim-badge").filter({ hasText: text("common.status.undeveloped") }), e.id).toHaveCount(1);
  }
  await expect(main(page).locator(".tree .mn").first()).toBeVisible();
});

test("argument-gsn.partial: with no run every developed claim reads No run yet, and the panel shows no verdict and no numbers", async ({ page }) => {
  await go(page, "?state=partial");
  const root = cell(page, "partial");
  const developed = claims(EMPTY).filter((c) => !isUndeveloped(c as never, EMPTY.claims as never));
  expect(developed.length).toBeGreaterThan(1);
  for (const c of developed) {
    await expect(root.locator(`.tree a[data-claim-id="${c.id}"]`).locator("xpath=ancestor::div[contains(@class,'node')][1]").locator(".claim-badge")).toHaveText(new RegExp(text("common.status.norun")));
  }
  for (const c of developed.slice(0, 3)) {
    await go(page, `?state=partial&claim=${c.id}`); // a claim link drops ?state=, so each claim is opened by URL
    const p = root.locator("[data-panel]");
    await expect(p.getByRole("heading", { level: 2 })).toContainText(c.id);
    await expect(p.getByText(/is supported/)).toHaveCount(0);
    await expect(p.locator('[data-section="criterion"], [data-section="miles"]')).toHaveCount(0);
    // no digit outside the ids
    const digits = await p.evaluate((el) => {
      const c = el.cloneNode(true) as HTMLElement;
      c.querySelectorAll(".id").forEach((n) => n.remove());
      return /\d\d|\d[.,]\d/.test(c.innerText); // a figure; the claim text itself may carry a lone digit ("RR below 1")
    });
    expect(digits, c.id).toBe(false);
  }
});

// statusOf, the one rule for both screens: run_id null is no run; with a run, a claim the snapshot lacks is "Status unavailable"
test("argument-gsn.status-rule: no run reads no-run for developed claims; a claim missing from a run reads error; undeveloped stays undeveloped", () => {
  for (const c of claims(EMPTY)) {
    const want = isUndeveloped(c as never, EMPTY.claims as never) ? "undeveloped" : "no-run";
    expect(statusOf(c as never, EMPTY.claims as never, EMPTY.meta.run_id), c.id).toBe(want);
  }
  // a developed claim the run has no entry for (made by dropping one from the partial fixture)
  const [lost, ...kept] = claims(PARTIAL).filter((c) => c.id in PARTIAL.claims && !isUndeveloped(c as never, PARTIAL.claims as never));
  const without = Object.fromEntries(Object.entries(PARTIAL.claims).filter(([id]) => id !== lost.id));
  expect(statusOf(lost as never, without as never, PARTIAL.meta.run_id), lost.id).toBe("error");
  for (const c of kept) expect(statusOf(c as never, PARTIAL.claims as never, PARTIAL.meta.run_id), c.id).not.toMatch(/^(no-run|error)$/);
});

// #80: assemble decides it; the UI reads the flag. G-monitor is not flagged in case.yaml (only its strategy is), so the page can only know from claims.
test("argument-gsn.undeveloped-flag: a claim the snapshot flags reads Undeveloped, one it does not flag does not, whatever its supports are", async ({ page }) => {
  const flagged = CLAIMS.filter((c) => IDEAL.claims[c.id]?.undeveloped);
  const derived = flagged.filter((c) => !c.undeveloped);
  expect(derived.length, "a claim flagged by assemble though case.yaml does not flag it").toBeGreaterThan(0);
  expect(flagged.length).toBeGreaterThanOrEqual(UNDEV.length);
  const isFlagged = (c: El, claims: Snap["claims"]) => isUndeveloped(c as never, claims as never);
  for (const c of CLAIMS) expect(isFlagged(c, IDEAL.claims), c.id).toBe(c.undeveloped || !!IDEAL.claims[c.id]?.undeveloped);
  // the flag removed: the same claim no longer reads Undeveloped (the rule is not re-derived from its supports)
  const bare = Object.fromEntries(Object.entries(IDEAL.claims).map(([id, v]) => [id, { ...v, undeveloped: undefined }]));
  for (const c of derived) expect(statusOf(c as never, bare as never, IDEAL.meta.run_id), c.id).not.toBe("undeveloped");
  await go(page);
  for (const c of flagged) {
    const node = link(page, c.id).locator("xpath=ancestor::div[contains(@class,'node')][1]");
    await expect(node.locator(".claim-badge").filter({ hasText: text("common.status.undeveloped") }), c.id).toHaveCount(1);
    await expect(node, c.id).toHaveClass(/\bund\b/); // styled from the flag too, not only badged
  }
});
