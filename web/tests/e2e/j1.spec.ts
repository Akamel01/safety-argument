// S3 J-1 (T045, US1 acceptance 2, 3, 5): from home to a city x outcome claim in 6 steps; no dead end.
// test.fixme until the claim screen ticket un-skips it and fixes the selectors.
import { expect, test } from "@playwright/test";

test.fixme("J-1: home to a city x outcome claim in 6 steps", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Argument" }).click(); // step 1
  await page.getByRole("button", { name: /in-service/i }).click(); // step 2: expand the in-service branch
  await page.getByRole("link", { name: /injury/i }).first().click(); // step 3: a city x outcome claim

  // criterion, evidence, posterior median, interval, P(RR < 1) and the branch's residual-doubt list
  await expect(page.getByTestId("claim-criterion")).toBeVisible();
  await expect(page.getByTestId("claim-evidence")).toBeVisible();
  await expect(page.getByTestId("claim-posterior-median")).toBeVisible();
  await expect(page.getByTestId("claim-interval")).toBeVisible();
  await expect(page.getByTestId("claim-p-lt1")).toBeVisible();
  await expect(page.getByTestId("branch-residual-doubts")).toBeVisible();

  // no dead end: every link on the claim page leads somewhere that renders
  for (const href of await page.getByRole("main").getByRole("link").evaluateAll((a) => a.map((l) => l.getAttribute("href") ?? ""))) {
    if (href.startsWith("/")) expect((await page.request.get(href)).ok()).toBeTruthy();
  }
});
