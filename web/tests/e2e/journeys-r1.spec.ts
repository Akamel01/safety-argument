// S3 T121 (SC-016): each R1 journey completes within its optimal step count, counted by the journey helper
// (every goto and click): J-1 in 6, J-2 in 2, J-3 in 4, J-4 in 2, J-8 in 2. Plain build; the phone More tap is the one allowed extra.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { isPhone, journey, nav } from "../prototype/helpers";

type Snap = { elements: { id: string; type: string }[]; claims: Record<string, { leaf?: { results?: unknown } }> };
const SNAP: Snap = JSON.parse(readFileSync(join(process.cwd(), "data/snapshot.json"), "utf8"));
const LEAF = SNAP.elements.find((e) => e.type === "claim" && SNAP.claims[e.id]?.leaf?.results)!.id;

test("J-1 in 6 steps: home, Argument, claim in the tree, its page", async ({ page }) => {
  const j = await journey(page, 6, { reads: 2 });
  await j.goto("/"); // 1
  await nav(page, "Argument"); // 2
  await page.locator(`.tree a[data-claim-id="${LEAF}"]`).click(); // 3 (the branch is open by default)
  await page.getByRole("link", { name: /claim page/i }).click(); // 4
  await expect(page.getByRole("heading", { level: 1 })).toContainText(LEAF);
  await expect(page.locator("[data-section=results] table")).toBeVisible();
  j.done();
});

test("J-2 in 2 steps: home is the answer, one read", async ({ page }) => {
  const j = await journey(page, 2, { reads: 1 });
  await j.goto("/");
  await expect(page.getByRole("link", { name: "Open the argument" })).toBeVisible();
  j.done();
});

test("J-3 in 4 steps: home to the ledger", async ({ page }) => {
  const j = await journey(page, 4, { reads: 2 });
  await j.goto("/");
  await nav(page, "Confidence");
  await expect(page.getByTestId("defeater-ledger")).toBeVisible();
  await expect(page.getByTestId("branch-mn").first()).toBeVisible();
  j.done();
});

test("J-4 in 2 steps: GSN to CAE", async ({ page }) => {
  const j = await journey(page, 2);
  await j.goto("/argument/");
  await page.locator("nav[aria-label='Argument view'] a").last().click();
  await expect(page).toHaveURL(/\/argument\/cae\//);
  j.done();
});

test("J-8 in 2 steps: home to Standards", async ({ page }) => {
  const j = await journey(page, 2, { reads: 0, extra: isPhone(page) ? 1 : 0 }); // phone: the More tap
  await j.goto("/");
  await nav(page, "Standards");
  await expect(page.getByTestId("standards-matrix").first()).toBeVisible();
  j.done();
});
