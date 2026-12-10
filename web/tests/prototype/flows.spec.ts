// T012 (S3, SC-016): J-1, J-2, J-3, J-4 and J-8 by clicks only, within each journey's optimal step count.
// Runs in every project, so at 1280x800 and 375x667 (and the three engines).
// Budget = optimal steps minus the journey's read steps; gotos and clicks are counted for real (helpers.ts).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { DISCLAIMER, isPhone, journey, nav } from "./helpers";

test("J-1 follow the argument to a claim (6 steps, 1 is a read)", async ({ page }) => {
  const j = await journey(page, 6, { reads: 1 });
  await j.goto("/"); // J-1.1
  await nav(page, "Argument"); // J-1.2
  await expect(page.getByRole("heading", { level: 1, name: "Argument" })).toBeVisible();
  // the argument tree opens every branch by default (ArgumentTree), so J-1.3 (open the developed branch) needs no click;
  // J-1.4 is then two clicks: select the claim, then Open claim page (docs/ui/01-discovery/flows.md)
  await expect(page.getByRole("button", { name: /Supporting elements of G-inservice/ })).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator(".tree .claim-badge").filter({ hasText: "Undeveloped" }).first()).toBeVisible(); // undeveloped branches are marked
  await page.getByRole("link", { name: /G-phx-any/ }).click(); // J-1.3: select the claim, the panel fills
  await page.getByRole("link", { name: "Open claim page" }).click(); // J-1.4
  await expect(page.getByRole("heading", { level: 1 })).toContainText("G-phx-any");
  // J-1.5 read: criterion, evidence (placeholder sources, no links to real ones), results per spread
  for (const h of ["Acceptance criterion", "Evidence", "Results per benchmark spread", "Defeaters"]) {
    await expect(page.getByRole("heading", { name: h })).toBeVisible();
  }
  await expect(page.getByRole("region", { name: "Evidence" }).getByText("fixture (placeholder)").first()).toBeVisible();
  await expect(page.locator("a[href^='https://']")).toHaveCount(0);
  await expect(page.getByRole("table", { name: "Results per benchmark spread" }).getByRole("row")).toHaveCount(4); // head + 3 spreads
  await page.getByRole("link", { name: /residual doubts/i }).click(); // J-1.6
  await expect(page).toHaveURL(/\/confidence\/#/);
  await expect(page.getByRole("heading", { name: /Residual doubts/ }).first()).toBeVisible();
  j.done();
});

test("J-2 headline on a phone: first screen needs no scrolling (2 steps, 1 is a read)", async ({ page }) => {
  const j = await journey(page, 2, { reads: 1 });
  await j.goto("/");
  const bottomNav = page.getByRole("navigation", { name: "Main (phone)", exact: true });
  const usable = (page.viewportSize()?.height ?? 0) - ((await bottomNav.isVisible()) ? ((await bottomNav.boundingBox())?.height ?? 0) : 0);
  const main = page.locator("main");
  for (const el of [
    main.getByRole("heading", { level: 1, name: /Safety argument for an illustrative robotaxi fleet/ }),
    main.getByText(/machine-readable safety case in GSN v3/),
    main.getByText(/Top claim: Unsupported\. \d+ of \d+ branches are deliberately undeveloped\./),
    main.getByText(/Developed branch: \d+ of \d+ claims supported; \d+ unsupported; \d+ defeated\./),
    main.getByText(DISCLAIMER),
    main.getByRole("link", { name: "Open the argument" }),
  ]) {
    await expect(el).toBeVisible();
    // boundingBox does not wait, and hydration may swap the prerendered nodes between calls: poll until it measures
    await expect
      .poll(async () => { const b = await el.boundingBox(); return b ? b.y + b.height : Infinity; }, { message: "element on first screen" })
      .toBeLessThanOrEqual(usable);
  }
  await expect(page.locator(".fx")).toHaveCount(0); // home reads the snapshot: no fixture marker
  j.done();
});

test("J-3 confidence and what would change my mind (4 steps, 2 are reads)", async ({ page }) => {
  // the page reads the assembled snapshot, so what it must show is read from the same file, never typed in
  const snap = JSON.parse(readFileSync(join(process.cwd(), "data/snapshot.json"), "utf8")) as {
    branches: Record<string, { m: number; n: number }>;
    claims: Record<string, { leaf?: unknown }>;
  };
  const branches = Object.entries(snap.branches);
  const withResults = Object.keys(snap.claims).filter((id) => snap.claims[id].leaf);
  const j = await journey(page, 4, { reads: 2 });
  await j.goto("/");
  await nav(page, "Confidence");
  await expect(page.getByRole("heading", { level: 1, name: "Confidence" })).toBeVisible();
  // m|n per branch: the long form, with the counts of that branch
  const mn = page.getByTestId("branch-mn");
  await expect(mn).toHaveCount(branches.length);
  for (const [id, b] of branches) {
    const card = page.locator(`[data-branch="${id}"]`);
    await expect(card.getByTestId("branch-mn")).toContainText(`${b.m}|${b.n}`);
    await expect(card.getByTestId("branch-mn").getByText(b.n === 0 ? /no defeaters identified/ : new RegExp(`Baconian confidence ${b.m}\\|${b.n}: ${b.m} eliminated out of ${b.n} identified defeaters`))).toHaveCount(1);
  }
  await expect(page.getByRole("heading", { name: "Defeater ledger" })).toBeVisible();
  await expect(page.getByTestId("defeater-ledger").locator("tbody tr").first()).toBeVisible();
  // miles needed, or the reason it is not attainable or not needed, for every claim that has results (the serious-injury ones included)
  const miles = page.getByRole("region", { name: "Miles needed" });
  await expect(miles.getByTestId("claim-miles-needed")).toHaveCount(withResults.length);
  await expect(miles.getByRole("link", { name: "G-phx-serious", exact: true })).toBeVisible();
  await expect(miles.getByTestId("claim-miles-needed").filter({ hasText: "G-phx-serious" }).getByText(/About .* more rider-only miles|Not attainable|No further miles are needed/)).toBeVisible();
  await expect(page.getByRole("heading", { name: /Residual doubts/ }).first()).toBeVisible();
  j.done();
});

test("J-4 same argument in CAE (2 steps)", async ({ page }) => {
  const j = await journey(page, 2);
  await j.goto("/argument/?claim=G-phx-serious");
  // claims only (element type from the snapshot, not an id prefix): the CAE prototype also tags its strategies
  // TODO(ticket 24): /argument/cae still reads fixtures that mirror case.yaml; once it reads the snapshot, compare the full id sets
  const claimIds: string[] = (JSON.parse(readFileSync(join(process.cwd(), "data/snapshot.json"), "utf8")).elements as { id: string; type: string }[]).filter((e) => e.type === "claim").map((e) => e.id);
  const ids = () => page.locator("[data-claim-id]").evaluateAll((els, known) => els.map((e) => e.getAttribute("data-claim-id")!).filter((id) => known.includes(id)).sort(), claimIds);
  await expect(page.locator("[data-claim-id='G-top']")).toBeAttached(); // wait for hydration before reading ids
  const gsn = await ids();
  await page.getByRole("link", { name: "CAE view" }).click();
  await expect(page).toHaveURL(/\/argument\/cae\//);
  await expect(page.getByText(/Block type: \w+/).first()).toBeAttached(); // CAE content has rendered
  const cae = await ids();
  expect(cae).toEqual(gsn);
  expect(cae.length).toBeGreaterThanOrEqual(9);
  await expect(page.locator("[data-claim-id='G-phx-serious'][aria-current='true']")).toBeInViewport();
  j.done();
});

test("J-8 trace the argument to standards (2 steps; the phone needs one more tap, for More)", async ({ page }) => {
  const j = await journey(page, 2, { extra: isPhone(page) ? 1 : 0 });
  await j.goto("/");
  await nav(page, "Standards");
  await expect(page.getByRole("heading", { level: 1, name: "Standards" })).toBeVisible();
  await expect(page.getByText(/illustrative trace of the argument to standard clauses\. It is not a conformance assessment/)).toBeVisible();
  for (const std of ["UL 4600", "ISO 21448"]) await expect(page.getByRole("heading", { name: std })).toBeVisible();
  const row = page.getByRole("table").first().getByRole("row").nth(1);
  await expect(row).toContainText(/Addresses|Gap/);
  await expect(row).toContainText(/Primary text read|Table of contents only|Secondary source/);
  j.done();
});
