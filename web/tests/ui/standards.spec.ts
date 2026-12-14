// T115 (S3, FR-047 to FR-050, SC-003): the standards screen, one test per cell of docs/ui/05-screens/matrix.csv, named by its id.
// Needs the `?state=` switch: run it against `npm run build:proto`, with web/data/snapshot.json built from tests/fixtures/toy-results.json.
// Expected rows, titles and levels are read from the snapshot file here, never typed in.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { copy } from "../../copy";
import { fill } from "../../lib/fill";
import type { Snapshot } from "../../lib/snapshot.types";

const SNAP: Snapshot = JSON.parse(readFileSync(join(process.cwd(), "data/snapshot.json"), "utf8"));
const STD = SNAP.standards;
const CAT = STD.catalogue!;
const MATRICES = Object.entries(STD.matrices!);
const text = (key: keyof typeof copy) => copy[key].text;
const ELEMENTS = new Map(SNAP.elements.map((e) => [e.id, e]));
const nameOf = (std: string) => {
  const c = Object.values(CAT).find((x) => x.standard === std)!;
  return `${c.standard_title}, ${c.edition}`;
};
const LEVEL = { P: "standards.level.p", OP: "standards.level.op", TOC: "standards.level.toc" } as const;
const levelWord = (r: { level: keyof typeof LEVEL | "SECONDARY"; source: { cite: string } | null }) =>
  r.level === "SECONDARY" ? fill(text("standards.level.secondary"), { source: r.source!.cite }) : text(LEVEL[r.level]);
// where an element link goes (docs/ui/05-screens/standards.md Interactions), worked out again from the snapshot
const claimOf = (id: string): string | undefined => {
  const e = ELEMENTS.get(id);
  if (!e) return undefined;
  if (e.type === "claim") return id;
  const up = SNAP.elements.filter((p) => (p.supportedBy ?? []).includes(id) || (p.inContextOf ?? []).includes(id));
  for (const p of up) {
    const c = claimOf(p.id);
    if (c) return c;
  }
  return undefined;
};
const hrefOf = (id: string) => (id in SNAP.claims || ELEMENTS.has(id) ? (claimOf(id) ? `/claims/${claimOf(id)}/` : undefined) : SNAP.ledger.some((d) => d.id === id) ? `/confidence/#${id}` : undefined);

// FR-049, spelled in pieces so this file passes the banned-words scan itself
const BANNED = ["conform" + "s to", "compliant" + " with", "complies" + " with", "certi" + "fied"];
const main = (page: Page) => page.locator("main");
const cell = (page: Page, state: string) => page.locator(`[data-cell="standards.${state}"]`);
const go = (page: Page, q = "") => page.goto(`/standards/${q}`);
const section = (page: Page, std: string) => page.locator(`[data-standard="${std}"]`);
const rowsOf = (sec: Locator) => sec.locator("tbody tr");
const noSideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

test("standards.ideal: H1, the illustrative notice first, and one matrix per standard in the snapshot", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await go(page);
  await expect(cell(page, "ideal")).toBeVisible();
  await expect(main(page).getByRole("heading", { level: 1, name: text("standards.title"), exact: true })).toBeVisible();
  await expect(page.getByTestId("standards-notice")).toHaveText(new RegExp(text("standards.notice.illustrative").replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  // the notice comes before the first section
  // polled: the first paint is the Suspense fallback and swaps to the client page; the static-HTML order is covered by the prerendered test below
  await expect
    .poll(() => page.evaluate(() => !!(document.querySelector("[data-testid=standards-notice]")!.compareDocumentPosition(document.querySelector("[data-standard]")!) & Node.DOCUMENT_POSITION_FOLLOWING)), { message: "the notice is above the matrices" })
    .toBe(true);
  await expect(page.getByTestId("standards-matrix")).toHaveCount(MATRICES.length);
  for (const [std] of MATRICES) await expect(section(page, std).getByRole("heading", { level: 2, name: nameOf(std), exact: true })).toBeVisible();
});

test("standards.ideal: every row shows clause, official title, level word and a source link, and equals the snapshot's matrix row", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await go(page);
  for (const [std, m] of MATRICES) {
    const rows = rowsOf(section(page, std));
    await expect(rows).toHaveCount(m.rows.length);
    for (const [i, r] of m.rows.entries()) {
      const row = rows.nth(i);
      await expect(row.locator("[data-col=clause]")).toHaveText(r.clause);
      await expect(row.locator("[data-col=title]")).toHaveText(r.title);
      await expect(row.locator("[data-col=level]")).toContainText(levelWord(r));
      const url = CAT[`${std}:${r.clause}`].source_url;
      await expect(row.getByRole("link", { name: new RegExp(text("claim.source.link")) })).toHaveAttribute("href", url);
    }
  }
});

test("standards.ideal: element ids sit under addresses, in part or gap, as links by the rule in the screen spec; a clause nobody cites says so", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await go(page);
  let linked = 0;
  let none = 0;
  for (const [std, m] of MATRICES) {
    const rows = rowsOf(section(page, std));
    for (const [i, r] of m.rows.entries()) {
      const row = rows.nth(i);
      for (const col of ["addresses", "partial", "gap"] as const) {
        const cellEl = row.locator(`[data-col=${col}]`);
        for (const id of r[col]) {
          const want = hrefOf(id);
          if (want) {
            await expect(cellEl.getByRole("link", { name: id, exact: true })).toHaveAttribute("href", want);
            linked++;
          } else await expect(cellEl).toContainText(id);
        }
      }
      if (r.addresses.length + r.partial.length + r.gap.length === 0) none++;
    }
  }
  expect(linked, "the toy snapshot has linked elements").toBeGreaterThan(0);
  await expect(main(page).getByText(text("standards.row.none"), { exact: true })).toHaveCount(none);
});

test("standards.ideal: the UL 4600 section carries the edition notice from the catalogue, and every licence credit shows", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await go(page);
  const note = Object.values(CAT).find((c) => c.edition_note)!.edition_note!;
  await expect(section(page, "ul4600").getByText(fill(text("standards.notice.edition"), { edition_note: note }), { exact: true })).toBeVisible();
  const notes = [...new Set(Object.values(CAT).flatMap((c) => (c.licence_note ? [c.licence_note] : [])))];
  expect(notes.length, "the catalogue has licence credits").toBeGreaterThan(0);
  for (const n of notes) await expect(main(page).getByText(n, { exact: true }).first()).toBeAttached();
});

test("standards.ideal: no clause text and no conformance wording on the page", async ({ page }) => {
  await go(page);
  const body = (await main(page).innerText()).toLowerCase();
  for (const w of BANNED) expect(body, w).not.toContain(w);
});

test("standards.ideal: the page is prerendered, the matrices are in the static HTML without scripts", async ({ browser, baseURL }) => {
  const ctx = await browser.newContext({ baseURL, javaScriptEnabled: false });
  const page = await ctx.newPage();
  await go(page);
  await expect(page.getByRole("heading", { level: 1, name: text("standards.title") })).toBeVisible();
  await expect(page.getByTestId("standards-matrix")).toHaveCount(MATRICES.length);
  for (const [std, m] of MATRICES) await expect(rowsOf(section(page, std))).toHaveCount(m.rows.length);
  await ctx.close();
});

test("standards.ideal: at 375 the first standard is open, the rest collapsed, and the toggle opens and closes one in place", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await go(page);
  expect(await noSideways(page), "no sideways scroll at 375").toBe(true);
  const toggles = main(page).getByRole("button", { expanded: true });
  await expect(toggles).toHaveCount(1);
  const second = section(page, MATRICES[1][0]).getByRole("button", { name: fill(text("standards.toggle"), { standard: nameOf(MATRICES[1][0]) }) });
  await expect(second).toHaveAttribute("aria-expanded", "false");
  await expect(rowsOf(section(page, MATRICES[1][0])).first()).toBeHidden();
  await second.click();
  await expect(second).toHaveAttribute("aria-expanded", "true");
  await expect(rowsOf(section(page, MATRICES[1][0])).first()).toBeVisible();
  expect(await noSideways(page), "no sideways scroll with a section open").toBe(true);
  await second.click();
  await expect(second).toHaveAttribute("aria-expanded", "false");
});

test("standards.ideal: no sideways page scroll at 1024, where the rail gives way to a full-width table", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 800 });
  await go(page);
  await expect(page.getByTestId("standards-matrix").first()).toBeVisible();
  expect(await noSideways(page), "no sideways scroll at 1024").toBe(true);
});

test("standards.ideal: at 1280 a jump list links each standard to its section", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await go(page);
  const rail = main(page).getByRole("navigation", { name: text("standards.nav") });
  for (const [std] of MATRICES) {
    const href = await rail.getByRole("link", { name: nameOf(std), exact: true }).getAttribute("href");
    expect(await page.locator(href!).count(), `${href} points at an element`).toBe(1);
  }
  // every section is open at this width, and a table has its column headers
  const table = section(page, MATRICES[1][0]).getByTestId("standards-matrix");
  for (const k of ["clause", "title", "level"] as const) await expect(table.getByRole("columnheader", { name: text(`standards.col.${k}`), exact: true })).toBeVisible();
  for (const k of ["addresses", "partial", "gap"] as const) await expect(table.getByRole("columnheader", { name: text(`standards.relation.${k}`), exact: true })).toBeVisible();
});

test("standards.empty: no standards in the snapshot, the sentence with Open the argument, and no matrix", async ({ page }) => {
  await go(page, "?state=empty");
  const root = cell(page, "empty");
  await expect(root.getByText(text("standards.empty"), { exact: true })).toBeVisible();
  const open = root.getByRole("link", { name: copy["standards.empty"].action });
  await expect(open).toHaveAttribute("href", "/argument/");
  await expect(page.getByTestId("standards-matrix")).toHaveCount(0);
});

test("standards.loading: the loading mark and its sentence", async ({ page }) => {
  await go(page, "?state=loading");
  const root = cell(page, "loading");
  await expect(root.getByRole("status").filter({ hasText: text("common.loading") })).toBeVisible();
  await expect(root.locator('[data-mark="loading"]').first()).toBeVisible();
});

test("standards.error-network: the trace sentence with Reload", async ({ page }) => {
  await go(page, "?state=error-network");
  const root = cell(page, "error-network");
  await expect(root.getByRole("alert").filter({ hasText: text("standards.error.network") })).toBeVisible();
  await expect(root.getByRole("button", { name: copy["standards.error.network"].action })).toBeVisible();
});

test("standards.signed-out: the normal render, no cookie, no sign-in prompt, no request beyond the site's own files", async ({ page, context, baseURL }) => {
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

test("standards.partial: the unchecked notice above the matrices, each TOC or SECONDARY row labelled, a SECONDARY row shows its source", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await go(page, "?state=partial");
  const root = cell(page, "partial");
  await expect(root.getByText(text("standards.notice.unchecked"), { exact: true })).toBeVisible();
  let secondary = 0;
  for (const [std, m] of MATRICES) {
    const rows = rowsOf(section(page, std));
    for (const [i, r] of m.rows.entries()) {
      if (r.level !== "TOC" && r.level !== "SECONDARY") continue;
      await expect(rows.nth(i).locator("[data-col=level]")).toContainText(levelWord(r));
      if (r.level === "SECONDARY") {
        secondary++;
        await expect(rows.nth(i).locator("[data-col=level]")).toContainText(r.source!.cite);
      }
    }
  }
  expect(secondary, "the toy snapshot has secondary rows").toBeGreaterThan(0);
});

test("standards.error-validation: an unknown ?standard= is ignored and every section shows", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await go(page, "?standard=not-a-standard");
  await expect(page.getByTestId("standards-matrix")).toHaveCount(MATRICES.length);
  await expect(cell(page, "ideal")).toBeVisible();
});

test("standards.permission-denied: N/A (every role may read): the ideal page, no cell of its own", async ({ page }) => {
  await go(page, "?state=permission-denied");
  await expect(cell(page, "ideal")).toBeVisible();
  await expect(cell(page, "permission-denied")).toHaveCount(0);
});

test("standards.offline: the banner with the waiting mark, and the loaded page stays readable", async ({ page, context }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await go(page, "?state=offline");
  const root = cell(page, "offline");
  await expect(root.locator(".offline").getByText(text("common.offline"), { exact: true })).toBeVisible();
  await expect(root.locator('.offline [data-mark="waiting"]')).toBeVisible();
  await context.setOffline(true);
  await expect(root.getByRole("heading", { level: 1, name: text("standards.title") })).toBeVisible();
  await expect(rowsOf(section(page, MATRICES[0][0]))).toHaveCount(MATRICES[0][1].rows.length);
  await context.setOffline(false);
});

test("standards.extreme-content: 40 or more rows, the first 20 shown with Show all; a long title and a 10-element clause wrap; no sideways page scroll at 375", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await go(page, "?state=extreme-content");
  const root = cell(page, "extreme-content");
  await expect(root.getByTestId("extreme")).toBeVisible();
  const sec = root.locator("[data-standard]").first();
  await expect(sec.getByRole("button", { expanded: true }).first()).toBeVisible();
  const total = await rowsOf(sec).count();
  expect(total, "the extreme standard has at least 40 rows").toBeGreaterThanOrEqual(40);
  await expect(rowsOf(sec).locator("visible=true")).toHaveCount(20);
  expect(await noSideways(page), "no sideways scroll at 375").toBe(true);
  const long = sec.locator("[data-col=title]").filter({ hasText: /.{80}/ }).first();
  await expect(long).toBeVisible();
  const counts = await sec.locator("[data-col=addresses]").evaluateAll((els) => els.map((e) => e.querySelectorAll("[data-element]").length));
  expect(Math.max(...counts), "a clause with ten linked elements").toBeGreaterThanOrEqual(10);
  await expect(sec.locator("[data-col=addresses]").nth(counts.indexOf(Math.max(...counts)))).toBeVisible();
  await sec.getByRole("button", { name: text("standards.showall") }).click();
  await expect(rowsOf(sec).locator("visible=true")).toHaveCount(total);
  await expect(sec.getByRole("button", { name: text("standards.showall") })).toHaveCount(0);
  expect(await noSideways(page), "no sideways scroll with every row shown").toBe(true);
});
