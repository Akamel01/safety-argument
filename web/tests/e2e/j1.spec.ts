// S3 J-1 (T045, T083, US1 acceptance 2, 3, 5): from home to a city x outcome claim in 6 steps; no dead end.
// Needs the proto build (the shared `build:proto` Playwright run). Ids and values are read from the snapshot, never typed in.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { copy } from "../../copy";

type Snap = { elements: { id: string; type: string; text: string }[]; claims: Record<string, { leaf?: { results?: Record<string, unknown> } }> };
const SNAP: Snap = JSON.parse(readFileSync(join(process.cwd(), "data/snapshot.json"), "utf8"));
const LEAF = SNAP.elements.find((e) => e.type === "claim" && SNAP.claims[e.id]?.leaf?.results)!;

test("J-1: home to a city x outcome claim in 6 steps", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Argument", exact: true }).first().click(); // step 1
  await page.locator(`.tree a[data-claim-id="${LEAF.id}"]`).click(); // steps 2 and 3: the branch is open by default; select the claim
  await page.getByRole("link", { name: copy["argview.panel.claimpage"].text, exact: true }).click(); // step 4: the claim page

  // criterion, evidence, posterior median, interval, P(RR < 1) and the branch's residual-doubt list
  await expect(page.getByRole("heading", { level: 1 })).toContainText(LEAF.id);
  await expect(page.locator("[data-section=criterion]")).toBeVisible();
  await expect(page.locator("[data-section=evidence]")).toBeVisible();
  const table = page.locator("[data-section=results] table");
  for (const k of ["median", "interval", "prob"] as const) await expect(table.getByRole("columnheader", { name: copy[`data.col.${k}`].text, exact: true })).toBeVisible();
  const residual = page.getByRole("link", { name: copy["claim.link.branch"].text, exact: true });
  await expect(residual).toBeVisible();
  await residual.click(); // step 5: the branch's residual doubts
  await expect(page).toHaveURL(/\/confidence\/#G-/);

  // no dead end: every link on the claim page leads somewhere that renders
  await page.goto(`/claims/${LEAF.id}/`);
  for (const href of await page.getByRole("main").getByRole("link").evaluateAll((a) => a.map((l) => l.getAttribute("href") ?? ""))) {
    if (href.startsWith("/")) expect((await page.request.get(href.split("#")[0])).ok(), href).toBeTruthy();
  }
});
