// T012 (S3, SC-016): J-1, J-2, J-3, J-4 and J-8 by clicks only, within each journey's optimal step count.
// Runs in every project, so at 1280x800 and 375x667 (and the three engines).
import { expect, test } from "@playwright/test";
import { budget, DISCLAIMER, nav } from "./helpers";

test("J-1 follow the argument to a claim (6 steps)", async ({ page }) => {
  const b = budget(6);
  await page.goto("/");
  b.step(); // J-1.1 home
  await nav(page, "Argument");
  b.step(); // J-1.2
  await expect(page.getByRole("heading", { level: 1, name: "Argument" })).toBeVisible();
  const branch = page.getByRole("button", { name: /In-service/ });
  await expect(branch).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByText("Undeveloped").first()).toBeVisible(); // undeveloped branches are marked
  await branch.click();
  b.step(); // J-1.3
  await expect(branch).toHaveAttribute("aria-expanded", "true");
  await page.getByRole("link", { name: /G-phx-any/ }).click();
  b.step(); // J-1.4
  await expect(page.getByRole("heading", { level: 1 })).toContainText("G-phx-any");
  for (const h of ["Acceptance criterion", "Evidence", "Results per benchmark spread", "Defeaters"]) {
    await expect(page.getByRole("heading", { name: h })).toBeVisible();
  }
  await expect(page.locator("a[href^='https://']").first()).toBeVisible(); // source link
  await expect(page.getByRole("table", { name: "Results per benchmark spread" }).getByRole("row")).toHaveCount(4); // head + 3 spreads
  b.step(); // J-1.5 read
  await page.getByRole("link", { name: /residual doubts/i }).click();
  b.step(); // J-1.6
  await expect(page).toHaveURL(/\/confidence\/#/);
  await expect(page.getByRole("heading", { name: /Residual doubts/ }).first()).toBeVisible();
  b.done();
});

test("J-2 headline on a phone: first screen needs no scrolling (2 steps)", async ({ page }) => {
  const b = budget(2);
  await page.goto("/");
  b.step();
  const bottomNav = page.getByRole("navigation", { name: "Main (phone)", exact: true });
  const usable = (page.viewportSize()?.height ?? 0) - ((await bottomNav.isVisible()) ? ((await bottomNav.boundingBox())?.height ?? 0) : 0);
  const main = page.locator("main");
  for (const el of [
    main.getByRole("heading", { level: 1, name: /Safety argument for an illustrative robotaxi fleet/ }),
    main.getByText(/machine-readable safety case in GSN v3/),
    main.getByText(/Top claim: Unsupported\. 3 of 4 branches are deliberately undeveloped\./),
    main.getByText(/Developed branch: 6 of 9 claims supported; 3 unsupported; 0 defeated\./),
    main.getByText(DISCLAIMER),
    main.getByRole("link", { name: "Open the argument" }),
  ]) {
    const box = await el.boundingBox();
    expect(box, "element on first screen").not.toBeNull();
    expect(box!.y + box!.height).toBeLessThanOrEqual(usable);
  }
  b.step();
  await expect(page.locator(".fx").first()).toHaveText("fixture"); // numbers are marked as fixtures
  b.done();
});

test("J-3 confidence and what would change my mind (4 steps)", async ({ page }) => {
  const b = budget(4);
  await page.goto("/");
  b.step();
  await nav(page, "Confidence");
  b.step();
  await expect(page.getByRole("heading", { level: 1, name: "Confidence" })).toBeVisible();
  await expect(page.getByText(/Baconian confidence \d+\|\d+: \d+ eliminated out of \d+ identified defeaters/)).toHaveCount(4);
  await expect(page.getByRole("heading", { name: "Defeater ledger" })).toBeVisible();
  b.step();
  const miles = page.getByRole("region", { name: "Miles needed" });
  await expect(miles.getByText("G-phx-serious")).toBeVisible();
  await expect(miles.getByText(/About .* more rider-only miles|Not attainable/).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: /Residual doubts/ }).first()).toBeVisible();
  b.step();
  b.done();
});

test("J-4 same argument in CAE (2 steps)", async ({ page }) => {
  const b = budget(2);
  await page.goto("/argument/?claim=G-phx-serious");
  b.step();
  const ids = () => page.locator("[data-claim-id]").evaluateAll((els) => els.map((e) => e.getAttribute("data-claim-id")).sort());
  await expect(page.locator("[data-claim-id='G-top']")).toBeAttached(); // wait for hydration before reading ids
  const gsn = await ids();
  await page.getByRole("link", { name: "CAE view" }).click();
  b.step();
  await expect(page).toHaveURL(/\/argument\/cae\//);
  await expect(page.getByText(/Block type: \w+/).first()).toBeAttached(); // CAE content has rendered
  const cae = await ids();
  expect(cae).toEqual(gsn);
  expect(cae.length).toBeGreaterThanOrEqual(9);
  await expect(page.getByText(/Block type: \w+/).first()).toBeVisible();
  await expect(page.locator("[data-claim-id='G-phx-serious'][aria-current='true']")).toBeInViewport();
  b.done();
});

test("J-8 trace the argument to standards (2 steps)", async ({ page }) => {
  const b = budget(2);
  await page.goto("/");
  b.step();
  await nav(page, "Standards");
  b.step();
  await expect(page.getByRole("heading", { level: 1, name: "Standards" })).toBeVisible();
  await expect(page.getByText(/illustrative trace of the argument to standard clauses\. It is not a conformance assessment/)).toBeVisible();
  for (const std of ["UL 4600", "ISO 21448"]) await expect(page.getByRole("heading", { name: std })).toBeVisible();
  const row = page.getByRole("table").first().getByRole("row").nth(1);
  await expect(row).toContainText(/Addresses|Gap/);
  await expect(row).toContainText(/Primary text read|Table of contents only|Secondary source/);
  b.done();
});
