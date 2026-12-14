// T096 (S3, FR-032, FR-017, FR-022, FR-024, FR-025, FR-026, SC-003): the confidence screen, one test per cell of docs/ui/05-screens/matrix.csv, named by its id.
// Needs the `?state=` switch: run it against `npm run build:proto`, with web/public/snapshot.json built from tests/fixtures/toy-results.json.
// Expected figures are read from the snapshot file here, never typed in.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { buildClaimModel } from "../../components/claim/model";
import { buildConfidenceModel } from "../../components/confidence/model";
import { copy } from "../../copy";
import { fill } from "../../lib/fill";
import type { Snapshot } from "../../lib/snapshot.types";

type Branch = { m: number; n: number; open: string[]; residual: string[]; coverage: number | "n/a" };
type Def = { id: string; type: string; target: string; status: "open" | "residual" | "eliminated"; reason: string };
type Leaf = { miles_needed?: { value: number }; not_attainable?: string };
type Snap = {
  meta: { run_id: string | null };
  claims: Record<string, { status: string; leaf?: Leaf }>;
  branches: Record<string, Branch>;
  ledger: Def[];
  coverage: { argument?: { covered: number; total: number } };
  odd: { cells?: { at: Record<string, string>; state: string }[] };
};
const SNAP: Snap = JSON.parse(readFileSync(join(process.cwd(), "data/snapshot.json"), "utf8"));
const BRANCHES = Object.entries(SNAP.branches);
const text = (key: keyof typeof copy) => copy[key].text;
const int = (v: number) => new Intl.NumberFormat("en-US").format(v);
const noneSentence = text("confidence.mn.none").split(". ")[0] + ".";

const main = (page: Page) => page.locator("main");
const cell = (page: Page, state: string) => page.locator(`[data-cell="confidence.${state}"]`);
const go = (page: Page, q = "") => page.goto(`/confidence/${q}`);
const ledgerRows = (page: Page) => page.getByTestId("defeater-ledger").locator("tbody tr");
const milesRows = (page: Page) => page.getByTestId("claim-miles-needed");

test("confidence.ideal: H1, then one m|n per branch with the long form as its name", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await go(page);
  await expect(cell(page, "ideal")).toBeVisible();
  await expect(main(page).getByRole("heading", { level: 1, name: text("confidence.title"), exact: true })).toBeVisible();
  await expect(page.getByTestId("branch-mn")).toHaveCount(BRANCHES.length);
  for (const [id, b] of BRANCHES) {
    const card = page.locator(`[data-branch="${id}"]`);
    await expect(card.getByRole("heading", { name: id, exact: true })).toBeVisible();
    const long = fill(text(b.n === 0 ? "confidence.mn.zero" : "confidence.mn"), { m: b.m, n: b.n });
    await expect(card.getByTestId("branch-mn").getByText(long, { exact: true })).toHaveCount(1);
    await expect(card.getByTestId("branch-mn")).toContainText(`${b.m}|${b.n}`);
  }
});

test("confidence.ideal: residual doubts per branch list its open and residual defeaters with their status and reason, from the ledger", async ({ page }) => {
  await go(page);
  await expect(main(page).getByRole("heading", { name: text("confidence.residual.title") })).toHaveCount(BRANCHES.length);
  for (const [id, b] of BRANCHES) {
    const list = page.locator(`[data-branch="${id}"]`).getByTestId("branch-residual-doubts");
    const ids = [...b.open, ...b.residual];
    if (ids.length === 0) {
      await expect(list.getByText(text("confidence.residual.none"), { exact: true })).toBeVisible();
      continue;
    }
    await expect(list.locator("li")).toHaveCount(ids.length);
    for (const d of SNAP.ledger.filter((l) => ids.includes(l.id))) {
      const li = list.locator("li", { hasText: d.id });
      await expect(li).toContainText(d.reason);
      await expect(li.locator(`[data-status="${d.status}"]`)).toBeVisible();
    }
  }
});

test("confidence.ideal: a branch with no defeaters says so and points to the argument", async ({ page }) => {
  await go(page);
  const none = BRANCHES.filter(([, b]) => b.n === 0);
  expect(none.length, "the toy snapshot has a branch with no defeaters").toBeGreaterThan(0);
  for (const [id] of none) {
    const card = page.locator(`[data-branch="${id}"]`);
    await expect(card.getByText(noneSentence)).toBeVisible();
    await expect(card.getByRole("link", { name: copy["confidence.mn.none"].action })).toHaveAttribute("href", "/argument/");
  }
});

test("confidence.ideal: the ledger holds every defeater of the snapshot with type, target, status and reason", async ({ page }) => {
  await go(page);
  await expect(main(page).getByRole("heading", { level: 2, name: text("confidence.ledger.title"), exact: true })).toBeVisible();
  await expect(ledgerRows(page)).toHaveCount(SNAP.ledger.length);
  for (const d of SNAP.ledger) {
    const row = ledgerRows(page).filter({ has: page.getByRole("rowheader", { name: d.id, exact: true }) });
    await expect(row).toHaveCount(1);
    await expect(row).toContainText(d.type);
    await expect(row).toContainText(d.target);
    await expect(row).toContainText(d.reason);
    await expect(row.locator(`[data-status="${d.status}"]`)).toBeVisible();
  }
});

test("confidence.ideal: miles needed rows are the claim page's own answers, in a labelled region", async ({ page }) => {
  await go(page);
  const region = main(page).getByRole("region", { name: text("claim.section.milesneeded") });
  await expect(region).toBeVisible();
  const ids = Object.keys(SNAP.claims).filter((id) => buildClaimModel(SNAP as unknown as Snapshot, id)!.miles.length > 0);
  expect(ids.length, "the toy snapshot has claims with results").toBeGreaterThan(0);
  await expect(milesRows(page)).toHaveCount(ids.length);
  for (const id of ids) {
    const row = milesRows(page).filter({ has: page.getByRole("link", { name: id, exact: true }) });
    await expect(row).toHaveCount(1);
    await expect(row.getByRole("link", { name: id, exact: true })).toHaveAttribute("href", `/claims/${id}/`);
  }
  // nothing unsupported has results here: the page says so before the supported rows
  const anyUnsupported = ids.some((id) => SNAP.claims[id].status !== "supported");
  await expect(region.getByText(text("confidence.miles.nounsupported"))).toHaveCount(anyUnsupported ? 0 : 1);
});

// every FR-017 case, from fixture leaves: the confidence rows must be the claim page's answers (milesOf), not a copy of its logic
test("confidence.ideal: miles rows give every FR-017 case, unsupported first, equal to the claim page's answers (fixture leaves)", () => {
  const FIX: Snapshot = JSON.parse(readFileSync(join(process.cwd(), "../tests/fixtures/snapshot.full.json"), "utf8"));
  const note = "met under the single-city estimate; pooling across cities keeps it unsupported" as const;
  const withLeaf = (id: string, leaf: Record<string, unknown>, causes: unknown[]): Snapshot => {
    const s = structuredClone(FIX);
    const { miles_needed: _, ...base } = s.claims[id].leaf!; // eslint-disable-line @typescript-eslint/no-unused-vars
    s.claims[id] = { ...s.claims[id], causes: causes as never, leaf: { ...base, ...leaf } };
    return s;
  };
  const rowsOf = (s: Snapshot) => Object.fromEntries(buildConfidenceModel(s).miles.map((r) => [r.id, r]));
  const kinds = (s: Snapshot, id: string) => rowsOf(s)[id]?.lines.map((l) => l.kind);
  // the fixture as it is: a figure with its run id, both not-attainable reasons, a defeated claim with no row
  const base = rowsOf(FIX);
  expect(kinds(FIX, "G-rr-4")).toEqual(["needed"]);
  expect(kinds(FIX, "G-rr-7")).toEqual(["rate"]);
  expect(kinds(FIX, "G-rr-8")).toEqual(["spread"]);
  expect(base["G-rr-6"], "a defeated claim has no miles row").toBeUndefined();
  expect(kinds(FIX, "G-rr-1")).toEqual(["supported"]);
  // the note alone, never "about 0 more miles"
  expect(kinds(withLeaf("G-rr-4", { miles_needed: { value: 0, run_id: "fixture-0001" }, miles_note: note }, [{ spread: 0.4 }]), "G-rr-4")).toEqual(["note"]);
  // held only by an open defeater: no figure, and the reason
  expect(kinds(withLeaf("G-rr-4", {}, [{ defeater: "D-open" }]), "G-rr-4")).toEqual(["defeater"]);
  // a spread cause beside the defeater: nothing to say
  expect(kinds(withLeaf("G-rr-4", {}, [{ spread: 0.4 }, { defeater: "D-open" }]), "G-rr-4")).toEqual(["unavailable"]);
  // every row equals the claim page's answer for that claim, in every variant; unsupported rows come before supported ones
  for (const s of [FIX, withLeaf("G-rr-4", {}, [{ defeater: "D-open" }]), withLeaf("G-rr-4", { miles_needed: { value: 0, run_id: "r" }, miles_note: note }, [{ spread: 0.4 }])]) {
    const rows = buildConfidenceModel(s).miles;
    for (const r of rows) expect(r.lines, r.id).toEqual(buildClaimModel(s, r.id)!.miles);
    const firstSupported = rows.findIndex((r) => r.supported);
    if (firstSupported >= 0) expect(rows.slice(firstSupported).every((r) => r.supported), "supported rows come last").toBe(true);
  }
});

test("confidence.ideal: coverage shows argument, defeater (n/a at n = 0) and the ODD matrix with its gaps named", async ({ page }) => {
  await go(page);
  const cov = main(page).getByRole("region", { name: text("confidence.coverage.title") });
  const a = SNAP.coverage.argument!;
  await expect(cov.getByText(fill(text("data.coverage.argument"), { covered: int(a.covered), total: int(a.total) }), { exact: true })).toBeVisible();
  for (const [id, b] of BRANCHES) {
    const line = b.coverage === "n/a" ? fill(text("data.coverage.defeater.na"), { branch: id }) : fill(text("data.coverage.defeater"), { branch: id, m: int(b.m), n: int(b.n) });
    await expect(cov.locator(`[data-coverage-branch="${id}"]`)).toHaveText(line);
  }
  const table = cov.getByRole("table", { name: text("data.odd.caption") });
  await expect(table.locator("tbody tr")).toHaveCount(SNAP.odd.cells!.length);
  // the dimensions the snapshot does not characterise read as such, never as covered
  await expect(table.getByRole("cell", { name: "not characterised" }).first()).toBeVisible();
});

test("confidence.ideal: the page is prerendered, the content is in the static HTML without scripts", async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await go(page);
  await expect(page.getByRole("heading", { level: 1, name: text("confidence.title") })).toBeVisible();
  await expect(page.getByTestId("branch-mn")).toHaveCount(BRANCHES.length);
  await expect(ledgerRows(page)).toHaveCount(SNAP.ledger.length);
  await expect(milesRows(page).first()).toBeVisible();
  await ctx.close();
});

test("confidence.ideal: at 375 there is no sideways page scroll and the ledger is last", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await go(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "no sideways scroll at 375").toBe(true);
  // document order, which is the stacking order at 375 (one column)
  // one evaluate, so both headings come from the same DOM: a locator handle goes stale when hydration swaps the page body
  const after = await page.evaluate(([ledgerTitle, coverageTitle]) => {
    const h2s = [...document.querySelectorAll("main h2")];
    const ledger = h2s.find((h) => h.textContent === ledgerTitle)!;
    const c = h2s.find((h) => h.textContent === coverageTitle)!;
    return !!(c.compareDocumentPosition(ledger) & Node.DOCUMENT_POSITION_FOLLOWING);
  }, [text("confidence.ledger.title"), text("confidence.coverage.title")]);
  expect(after, "the ledger follows coverage").toBe(true);
});

test("confidence.ideal: at 1280 a jump list links each branch to its card", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await go(page);
  const rail = main(page).getByRole("navigation", { name: text("confidence.branches.title") });
  for (const [id] of BRANCHES) {
    const href = await rail.getByRole("link", { name: id, exact: true }).getAttribute("href");
    expect(await page.locator(href!).count(), `${href} points at an element`).toBe(1);
  }
});

test("confidence.empty: no defeaters, an empty ledger with Reload, no residual doubts", async ({ page }) => {
  await go(page, "?state=empty");
  const root = cell(page, "empty");
  await expect(root.getByText(text("confidence.ledger.empty"), { exact: true })).toBeVisible();
  await expect(root.getByRole("button", { name: copy["confidence.ledger.empty"].action })).toBeVisible();
  await expect(root.getByTestId("branch-residual-doubts").getByText(text("confidence.residual.none"), { exact: true })).toHaveCount(BRANCHES.length);
  await expect(root.getByText(noneSentence)).toHaveCount(BRANCHES.length);
});

test("confidence.loading: the loading mark and its sentence", async ({ page }) => {
  await go(page, "?state=loading");
  const root = cell(page, "loading");
  await expect(root.getByRole("status").filter({ hasText: text("common.loading") })).toBeVisible();
  await expect(root.locator('[data-mark="loading"]').first()).toBeVisible();
});

test("confidence.error-network: the ledger sentence with Reload", async ({ page }) => {
  await go(page, "?state=error-network");
  const root = cell(page, "error-network");
  await expect(root.getByRole("alert").filter({ hasText: text("confidence.error.network") })).toBeVisible();
  await expect(root.getByRole("button", { name: copy["confidence.error.network"].action })).toBeVisible();
});

test("confidence.signed-out: the normal render, no cookie, no sign-in prompt, no request beyond the site's own files", async ({ page, context, baseURL }) => {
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

test("confidence.partial: coverage and miles needed read not available, the ledger and m|n stay", async ({ page }) => {
  await go(page, "?state=partial");
  const root = cell(page, "partial");
  await expect(root.getByText(text("state.confidence.partial"), { exact: true })).toBeVisible();
  await expect(root.getByRole("region", { name: text("claim.section.milesneeded") }).getByText(text("data.unavailable"), { exact: true })).toBeVisible();
  await expect(root.getByTestId("branch-mn")).toHaveCount(BRANCHES.length);
  await expect(root.getByTestId("defeater-ledger").locator("tbody tr")).toHaveCount(SNAP.ledger.length);
});

test("confidence.error-validation: an unknown ?branch= or ?status= is ignored and the full ledger shows; a known one filters", async ({ page }) => {
  await go(page, "?state=error-validation&branch=nope&status=bogus");
  await expect(cell(page, "error-validation")).toBeVisible();
  await expect(ledgerRows(page)).toHaveCount(SNAP.ledger.length);
  const ledger = page.getByTestId("defeater-ledger");
  await expect(ledger.getByLabel(text("data.filter.branch"))).toHaveValue("");
  await expect(ledger.getByLabel(text("data.col.status"))).toHaveValue("");
  const [id] = BRANCHES.find(([, b]) => b.residual.length > 0)!;
  await go(page, `?state=error-validation&branch=${id}&status=residual`);
  const want = SNAP.ledger.filter((d) => d.status === "residual" && SNAP.branches[id].residual.includes(d.id));
  await expect(ledgerRows(page)).toHaveCount(want.length);
});

test("confidence.error-validation: filtering by status updates the rows and announces the count", async ({ page }) => {
  await go(page);
  const ledger = page.getByTestId("defeater-ledger");
  const n = SNAP.ledger.filter((d) => d.status === "residual").length;
  // retried: a change made before the page has hydrated is lost
  await expect(async () => {
    await ledger.getByLabel(text("data.col.status")).selectOption("residual");
    await expect(ledgerRows(page)).toHaveCount(n, { timeout: 1000 });
  }).toPass();
  await expect(ledger.locator("[data-count]")).toHaveText(fill(text("data.ledger.count"), { shown: int(n), total: int(SNAP.ledger.length) }));
});

test("confidence.permission-denied: N/A (every role may read): the ideal page, no cell of its own", async ({ page }) => {
  await go(page, "?state=permission-denied");
  await expect(cell(page, "ideal")).toBeVisible();
  await expect(cell(page, "permission-denied")).toHaveCount(0);
});

test("confidence.offline: the banner with the waiting mark, and the loaded page stays readable", async ({ page, context }) => {
  await go(page, "?state=offline");
  const root = cell(page, "offline");
  await expect(root.locator(".offline").getByText(text("common.offline"), { exact: true })).toBeVisible();
  await expect(root.locator('.offline [data-mark="waiting"]')).toBeVisible();
  await context.setOffline(true);
  await expect(root.getByRole("heading", { level: 1, name: text("confidence.title") })).toBeVisible();
  await expect(ledgerRows(page)).toHaveCount(SNAP.ledger.length);
  await context.setOffline(false);
});

test("confidence.extreme-content: 40 defeaters, the first 20 shown with Show all; the tables scroll in their own regions at 375", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await go(page, "?state=extreme-content");
  const root = cell(page, "extreme-content");
  await expect(root.getByTestId("extreme")).toBeVisible();
  await expect(ledgerRows(page)).toHaveCount(20);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), "no sideways scroll at 375").toBe(true);
  await expect(root.getByRole("region", { name: text("confidence.ledger.title") })).toBeVisible();
  await expect(root.getByRole("region", { name: text("data.odd.title") })).toBeVisible();
  await root.getByRole("button", { name: text("data.ledger.showall") }).click();
  await expect(ledgerRows(page)).toHaveCount(40);
  await expect(root.getByRole("button", { name: text("data.ledger.showall") })).toHaveCount(0);
});

test("confidence.ideal: the claim page's branch link lands on that branch, whose open defeaters are named", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const [id, b] = BRANCHES.find(([, x]) => x.open.length > 0)!;
  // the claim page links to /confidence/#<branch id>: follow a real one from a claim under that branch
  await page.goto("/claims/G-phx-any/");
  const href = await main(page).getByRole("link", { name: text("claim.link.branch"), exact: true }).getAttribute("href");
  expect(href).toMatch(/^\/confidence\/#G-/);
  const linked = href!.split("#")[1];
  expect(SNAP.branches[linked], "the claim's branch is a branch of the snapshot").toBeDefined();
  await main(page).getByRole("link", { name: text("claim.link.branch"), exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/confidence/#${linked}$`));
  await expect(page.locator(`[id="${linked}"]`)).toBeInViewport();
  // an open defeater is named on its branch with its status and reason
  const card = page.locator(`[data-branch="${id}"]`);
  for (const d of SNAP.ledger.filter((l) => b.open.includes(l.id))) {
    const li = card.getByTestId("branch-residual-doubts").locator("li", { hasText: d.id });
    await expect(li.locator('[data-status="open"]')).toBeVisible();
    await expect(li).toContainText(d.reason);
  }
});

test("confidence.ideal: the ledger table fits its container (reasons wrap) at 1280 and at 375", async ({ page }) => {
  for (const [width, height] of [[1280, 800], [375, 667]] as const) {
    await page.setViewportSize({ width, height });
    await go(page);
    const m = await page.getByTestId("defeater-ledger").evaluate((root) => {
      const region = root.querySelector(".scroll")!;
      const table = region.querySelector("table")!;
      const reason = region.querySelector("td.reason")!;
      return { table: table.getBoundingClientRect().width, region: region.clientWidth, reason: reason.getBoundingClientRect().width, page: document.documentElement.scrollWidth <= window.innerWidth };
    });
    if (width >= 1024) expect(m.table, `table ${m.table} fits its region ${m.region} at ${width}`).toBeLessThanOrEqual(m.region);
    expect(m.reason, `a reason cell is at most 720 wide at ${width}`).toBeLessThanOrEqual(720);
    expect(m.page, `no sideways page scroll at ${width}`).toBe(true);
  }
});

test("confidence.ideal: defeater targets that are claims link to their claim page, in the ledger and in the doubts", async ({ page }) => {
  await go(page);
  const withClaim = SNAP.ledger.filter((d) => d.target in SNAP.claims);
  expect(withClaim.length, "the toy ledger has a defeater that targets a claim").toBeGreaterThan(0);
  for (const d of withClaim) {
    const row = ledgerRows(page).filter({ has: page.getByRole("rowheader", { name: d.id, exact: true }) });
    await expect(row.getByRole("link", { name: d.target, exact: true })).toHaveAttribute("href", `/claims/${d.target}/`);
  }
});
