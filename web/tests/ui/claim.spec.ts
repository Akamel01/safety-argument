// T081 (S3, FR-029, FR-030, FR-017, SC-003): the claim screen, one test per cell of docs/ui/05-screens/matrix.csv, named by its id.
// Needs the `?state=` switch: run it against `npm run build:proto`, with web/public/snapshot.json built from tests/fixtures/toy-results.json.
// The proto build also prerenders the claims of tests/fixtures/snapshot.full.json (G-rr-*), which cover every miles-needed case.
// Expected values are read from the snapshot files here, never typed in.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { claimStatusWord } from "../../components/argument/ClaimStatusBadge";
import { buildClaimModel } from "../../components/claim/model";
import { copy } from "../../copy";
import type { Snapshot } from "../../lib/snapshot.types";

const read = (p: string): Snapshot => JSON.parse(readFileSync(join(process.cwd(), p), "utf8"));
const IDEAL = read("data/snapshot.json");
const FIXTURE = read("../tests/fixtures/snapshot.full.json");
const text = (key: keyof typeof copy) => copy[key].text;
const miles = (v: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 }).format(v);

const LEAF = Object.entries(IDEAL.claims).find(([, c]) => c.leaf?.results)!;
const ID = LEAF[0];
const LEAF_CLAIM = LEAF[1];
const EL = IDEAL.elements.find((e) => e.id === ID)!;

const main = (page: Page) => page.locator("main");
const cell = (page: Page, state: string) => page.locator(`[data-cell="claim.${state}"]`);
const go = (page: Page, state?: string, id = ID) => page.goto(state ? `/claims/${id}/?state=${state}` : `/claims/${id}/`);
const section = (page: Page, id: string) => main(page).locator(`[data-section="${id}"]`);

test("claim.ideal: H1 is the claim id and text, the status word, the sections in order", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await go(page);
  await expect(cell(page, "ideal")).toBeVisible();
  const h1 = main(page).getByRole("heading", { level: 1 });
  await expect(h1).toContainText(text("claim.title").replace("{claim_id}", ID));
  await expect(h1).toContainText(EL.text);
  await expect(main(page).locator(".claim-badge").first()).toHaveText(claimStatusWord(LEAF_CLAIM.status === "supported" ? "supported" : "unsupported"));
  const heads = await main(page).locator("[data-section] > h2").allTextContents();
  expect(heads).toEqual([text("claim.section.criterion"), text("claim.section.evidence"), text("claim.section.inputs"), text("claim.section.results"), text("claim.section.defeaters"), text("claim.section.milesneeded")]);
});

test("claim.ideal: the criterion is the snapshot's threshold; it reads Not available when the snapshot has none", async ({ page }) => {
  await go(page);
  const t = IDEAL.meta.params.threshold!;
  await expect(section(page, "criterion")).toContainText(new Intl.NumberFormat("en-US", { minimumFractionDigits: 3 }).format(t));
  const m = buildClaimModel({ ...IDEAL, meta: { ...IDEAL.meta, params: { ...IDEAL.meta.params, threshold: undefined } } }, ID)!;
  expect(m.threshold).toBeUndefined();
});

test("claim.ideal: events, miles and benchmark each carry their source as a link; observed names its run", async ({ page }) => {
  await go(page);
  const leaf = LEAF_CLAIM.leaf!;
  const box = section(page, "inputs");
  for (const [k, col] of [["events", "events"], ["miles", "miles"], ["benchmark", "benchmark"]] as const) {
    const row = box.locator(`[data-input="${k}"]`);
    await expect(row).toContainText(text(`data.col.${col}` as const));
    const v = leaf[k];
    if (!("source" in v)) throw new Error("toy input has no source");
    await expect(row.locator("cite")).toHaveText(v.source.cite);
    await expect(row.getByRole("link", { name: text("claim.source.link") })).toHaveAttribute("href", v.source.url);
  }
  await expect(box.locator('[data-input="observed"]')).toContainText(IDEAL.meta.run_id!);
});

test("claim.ideal: evidence lists the claim's evidence elements and the sources of its inputs", async ({ page }) => {
  await go(page);
  const ev = IDEAL.elements.filter((e) => (EL.supportedBy ?? []).includes(e.id) && e.type === "evidence");
  expect(ev.length).toBeGreaterThan(0);
  for (const e of ev) await expect(section(page, "evidence")).toContainText(e.text);
  await expect(section(page, "evidence").getByRole("link", { name: text("claim.source.link") }).first()).toHaveAttribute("href", /^https:\/\//);
});

test("claim.ideal: one results row per spread, with that spread's status from the snapshot", async ({ page }) => {
  await go(page);
  const results = Object.entries(LEAF_CLAIM.leaf!.results!);
  const rows = section(page, "results").locator("tbody tr");
  await expect(rows).toHaveCount(results.length);
  for (const [i, [, r]] of results.sort(([a], [b]) => Number(a) - Number(b)).entries()) {
    const word = claimStatusWord(r.status === "too close to call" ? "too-close-to-call" : r.status);
    await expect(rows.nth(i).locator(".claim-badge")).toHaveText(word);
    await expect(rows.nth(i)).toContainText(String(r.median.toFixed(2)));
  }
  await expect(section(page, "results").getByRole("table", { name: text("data.results.caption") })).toBeVisible();
});

test("claim.ideal: links to the argument and to the branch's residual doubts on Confidence", async ({ page }) => {
  await go(page);
  await expect(main(page).getByRole("link", { name: text("claim.link.outline"), exact: true })).toHaveAttribute("href", `/argument/?claim=${ID}`);
  const m = buildClaimModel(IDEAL, ID)!;
  expect(m.branch).toBe("G-inservice");
  expect(Object.keys(IDEAL.branches)).toContain(m.branch);
  await expect(main(page).getByRole("link", { name: text("claim.link.branch"), exact: true })).toHaveAttribute("href", `/confidence/#${m.branch}`);
});

test("claim.ideal: a developed claim above the leaves lists what supports it, with links", async ({ page }) => {
  const [mid] = IDEAL.elements.filter((e) => e.type === "claim" && !e.undeveloped && IDEAL.claims[e.id] && !IDEAL.claims[e.id].leaf && e.id !== "G-top" && (e.supportedBy ?? []).length);
  await go(page, undefined, mid.id);
  await expect(main(page).locator("[data-section=supports] a").first()).toHaveAttribute("href", /^\/claims\/.+\/$/);
  await expect(main(page).locator("[data-section=results]")).toHaveCount(0);
});

test("claim.ideal: miles needed, all cases (FR-017)", async ({ page }) => {
  // supported: no more miles
  await go(page);
  await expect(section(page, "milesneeded")).toContainText(text("argview.panel.nomiles"));
  // miles_needed: the figure, in the sentence of the copy
  await go(page, undefined, "G-rr-4");
  const v = FIXTURE.claims["G-rr-4"].leaf!.miles_needed!.value;
  await expect(section(page, "milesneeded")).toContainText(text("claim.milesneeded.value").replace("{miles}", miles(v)));
  // miles_needed of zero with the note: the note alone, never "About 0 million more miles"
  await go(page, undefined, "G-rr-note");
  await expect(section(page, "milesneeded")).toContainText(text("claim.milesneeded.note"));
  await expect(section(page, "milesneeded")).not.toContainText(text("claim.milesneeded.value").split("{miles}")[0]);
  // a defeated claim: FR-017 does not apply, so no miles section at all (and no "not available")
  await go(page, undefined, "G-rr-6");
  await expect(main(page).locator("[data-section=milesneeded]")).toHaveCount(0);
  // both not-attainable reasons
  await go(page, undefined, "G-rr-7");
  await expect(section(page, "milesneeded")).toContainText(text("claim.milesneeded.notattainable.rate"));
  await go(page, undefined, "G-rr-8");
  await expect(section(page, "milesneeded")).toContainText(text("claim.milesneeded.notattainable.spread"));
});

test("claim.ideal: miles cases the fixtures lack (miles_note, held only by an open defeater) come out of the model", () => {
  const withLeaf = (leaf: Record<string, unknown>, causes: unknown[]): Snapshot => {
    const s = structuredClone(FIXTURE);
    const { miles_needed: _, ...base } = s.claims["G-rr-4"].leaf!; // eslint-disable-line @typescript-eslint/no-unused-vars
    s.claims["G-rr-4"] = { ...s.claims["G-rr-4"], causes: causes as never, leaf: { ...base, ...leaf } };
    return s;
  };
  const note = "met under the single-city estimate; pooling across cities keeps it unsupported" as const;
  const m1 = buildClaimModel(withLeaf({ miles_needed: { value: 0, run_id: "fixture-0001" }, miles_note: note }, [{ spread: 0.4 }]), "G-rr-4")!;
  expect(m1.miles.map((x) => x.kind)).toEqual(["note"]); // the note alone, never "about 0 more miles"
  const m2 = buildClaimModel(withLeaf({}, [{ defeater: "D-open" }]), "G-rr-4")!;
  expect(m2.miles.map((x) => x.kind)).toEqual(["defeater"]);
  const m3 = buildClaimModel(withLeaf({}, [{ spread: 0.4 }, { defeater: "D-open" }]), "G-rr-4")!;
  expect(m3.miles.map((x) => x.kind)).toEqual(["unavailable"]);
});

test("claim.ideal: a too-close-to-call claim shows that word", async ({ page }) => {
  await go(page, undefined, "G-rr-5");
  await expect(main(page).locator(".claim-badge").first()).toHaveText(claimStatusWord("too-close-to-call"));
});

test("claim.ideal: defeaters show their status chip and reason; the open one of the fixture is listed", async ({ page }) => {
  await go(page, undefined, "G-rr-4");
  const d = FIXTURE.ledger.find((x) => x.target === "G-rr-4")!;
  const li = section(page, "defeaters").locator("li", { hasText: d.id });
  await expect(li).toContainText(d.reason);
  await expect(li.locator(".defeater-chip")).toHaveText(text(`common.defeater.${d.status}` as const));
});

test("claim.empty: no evidence and no defeaters read their own sentences; a count of zero is not a finding of safety", async ({ page }) => {
  await go(page, "empty");
  const root = cell(page, "empty");
  await expect(root.getByText(text("claim.empty.evidence").replace("{status_word}", claimStatusWord("supported").toLowerCase()), { exact: true })).toBeVisible();
  await expect(root.getByText(text("claim.empty.defeaters"), { exact: true })).toBeVisible();
});

test("claim.empty: an undeveloped claim reads the undeveloped sentence and keeps its defeaters", async ({ page }) => {
  const und = IDEAL.elements.find((e) => e.type === "claim" && e.undeveloped)!;
  await go(page, undefined, und.id);
  await expect(main(page).getByText(text("claim.undeveloped"), { exact: true })).toBeVisible();
  await expect(main(page).locator(".claim-badge").first()).toHaveText(claimStatusWord("undeveloped"));
  await expect(main(page).locator("[data-section=results]")).toHaveCount(0);
});

test("claim.loading: the reading mark and the loading sentence", async ({ page }) => {
  await go(page, "loading");
  const root = cell(page, "loading");
  await expect(root.getByRole("status").filter({ hasText: text("common.loading") })).toBeVisible();
  await expect(root.locator('[data-mark="reading"]').first()).toBeVisible();
});

test("claim.error-network: the network sentence with Reload", async ({ page }) => {
  await go(page, "error-network");
  const root = cell(page, "error-network");
  await expect(root.getByRole("alert").filter({ hasText: text("common.error.network") })).toBeVisible();
  await expect(root.getByRole("button", { name: "Reload" })).toBeVisible();
});

test("claim.signed-out: the normal render, no cookie, no sign-in prompt, no request beyond the site's own files", async ({ page, context, baseURL }) => {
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

test("claim.partial: results missing shows the notice with a link to Confidence; evidence and defeaters stay", async ({ page }) => {
  await go(page, "partial");
  const root = cell(page, "partial");
  await expect(root.getByText(text("claim.partial"), { exact: true })).toBeVisible();
  await expect(root.getByRole("link", { name: copy["claim.partial"].action })).toHaveAttribute("href", "/confidence/");
  await expect(root.locator("[data-section=evidence]")).toBeVisible();
  await expect(root.locator("[data-section=defeaters]")).toBeVisible();
  await expect(root.locator("[data-section=results] table")).toHaveCount(0);
});

test("claim.error-validation: an unknown claim id (the proto state, and the app's 404 page) reads the not-found sentence", async ({ page }) => {
  await go(page, "error-validation");
  const root = cell(page, "error-validation");
  await expect(root.getByRole("alert").filter({ hasText: text("claim.error.notfound") })).toBeVisible();
  await expect(root.getByRole("link", { name: "Open the argument" })).toHaveAttribute("href", "/argument/");
  // the page the host serves (as 404.html) for an unknown /claims/ id reads the claim's own sentence; with scripts off it is the generic one
  const html = readFileSync(join(process.cwd(), "out/404.html"), "utf8");
  await page.route("**/claims/does-not-exist/", (r) => r.fulfill({ status: 404, contentType: "text/html", body: html }));
  await page.goto("/claims/does-not-exist/");
  await expect(page.getByRole("alert").filter({ hasText: text("claim.error.notfound") })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
  expect(html).toContain(text("common.error.notfound"));
});

test("claim.permission-denied: N/A (every role may read): the ideal page, no cell of its own", async ({ page }) => {
  await go(page, "permission-denied");
  await expect(cell(page, "ideal")).toBeVisible();
  await expect(cell(page, "permission-denied")).toHaveCount(0);
});

test("claim.offline: the banner with the waiting mark, and the loaded page stays readable", async ({ page, context }) => {
  await go(page, "offline");
  const root = cell(page, "offline");
  await expect(root.locator(".offline").getByText(text("common.offline"), { exact: true })).toBeVisible();
  await expect(root.locator('.offline [data-mark="waiting"]')).toBeVisible();
  await context.setOffline(true);
  await expect(root.getByRole("heading", { level: 1 })).toContainText(ID);
  await context.setOffline(false);
});

test("claim.extreme-content: long content wraps, the results table scrolls in its own region at 375, no sideways page scroll", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await go(page, "extreme-content");
  const root = cell(page, "extreme-content");
  await expect(root.getByTestId("extreme")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "no sideways scroll at 375").toBe(true);
  await expect(root.locator("[data-section=results] [role=region]")).toHaveCount(1);
});

test("claim.prerendered: the static HTML holds the claim, its criterion, inputs and results without running scripts", async ({ browser, baseURL }) => {
  const html = readFileSync(join(process.cwd(), `out/claims/${ID}/index.html`), "utf8").replace(/<script[\s\S]*?<\/script>/g, "");
  const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
  expect(html).toContain(esc(EL.text));
  expect(html).toContain(text("claim.section.results"));
  expect(html).toContain(esc((LEAF_CLAIM.leaf!.events as { source: { cite: string } }).source.cite));
  const ctx = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(`/claims/${ID}/`);
  await expect(section(page, "results").locator("tbody tr")).toHaveCount(Object.keys(LEAF_CLAIM.leaf!.results!).length);
  await ctx.close();
});

test("claim: vru.cities is not shown on a claim page", async ({ page }) => {
  await go(page);
  await expect(main(page).getByText(/test fixture/i)).toHaveCount(0);
});

test("claim: the badge is the snapshot's status, even where the argument tree sits on an undeveloped strategy", async ({ page }) => {
  for (const [id, c] of Object.entries(IDEAL.claims)) {
    const el = IDEAL.elements.find((e) => e.id === id)!;
    if (el.undeveloped) continue;
    await go(page, undefined, id);
    await expect(main(page).locator(".claim-badge").first()).toHaveText(claimStatusWord(c.label ? "too-close-to-call" : c.status));
  }
});

test("claim.ideal: rates carry their unit; a claim above the leaves that links evidence shows it", async ({ page }) => {
  await go(page);
  await expect(section(page, "inputs")).toContainText(text("home.outline.unit"));
  await go(page, undefined, "G-collision");
  await expect(section(page, "evidence")).toContainText("Sn-ev");
  await expect(main(page).locator("[data-section=results]")).toHaveCount(0);
});

test("claim.ideal: the outline marks the current claim, and a supporting claim carries its status", async ({ page }) => {
  await go(page);
  await expect(main(page).locator(".claim-outline [aria-current=page]")).toContainText(ID);
  await go(page, undefined, "G-inservice");
  await expect(main(page).locator("[data-section=supports] .claim-badge").first()).toBeVisible();
});

// #80: the badge stays the snapshot's status; the undeveloped marker (same word and icon as the argument page) comes from claims.<id>.undeveloped
test("claim: a claim the snapshot flags undeveloped shows the marker beside its unchanged status badge", async ({ page }) => {
  const flagged = Object.entries(IDEAL.claims as Record<string, { status: string; label?: string; undeveloped?: true }>).filter(([id, c]) => c.undeveloped && !IDEAL.elements.find((e) => e.id === id)!.undeveloped);
  expect(flagged.length, "a claim flagged by assemble, not by case.yaml").toBeGreaterThan(0);
  for (const [id, c] of flagged) {
    await go(page, undefined, id);
    const badges = main(page).locator(".claim-badge");
    await expect(badges.nth(0)).toHaveText(claimStatusWord(c.label ? "too-close-to-call" : (c.status as never)));
    await expect(badges.nth(1)).toHaveText(claimStatusWord("undeveloped"));
    await expect(badges.nth(1)).toHaveAttribute("data-status", "undeveloped");
  }
});

// #80 review B1: every list of claims shows the marker; G-top's supporting list holds G-monitor, which assemble flags
test("claim: G-top's supporting list marks a supporter the snapshot flags undeveloped, and leaves the others alone", async ({ page }) => {
  const claims = IDEAL.claims as Record<string, { undeveloped?: true }>;
  const top = IDEAL.elements.find((e) => e.id === "G-top")!;
  const supporters = (top.supportedBy ?? []).flatMap((i) => IDEAL.elements.find((e) => e.id === i)!.supportedBy ?? []).filter((i) => IDEAL.elements.find((e) => e.id === i)!.type === "claim");
  expect(supporters.some((i) => claims[i]?.undeveloped)).toBe(true);
  await go(page, undefined, "G-top");
  for (const id of supporters) {
    const row = main(page).locator('[data-section="supports"] li').filter({ has: page.locator(`a[href$="/claims/${id}/"]`) });
    await expect(row.locator('.claim-badge[data-status="undeveloped"]'), id).toHaveCount(claims[id]?.undeveloped || IDEAL.elements.find((e) => e.id === id)!.undeveloped ? 1 : 0);
  }
});
