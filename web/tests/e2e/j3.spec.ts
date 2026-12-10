// S3 J-3 (T092, US3, FR-032, SC-016): from home to the ledger, m|n per branch, residual doubts and miles needed in 4 steps.
// test.fixme until the confidence screen ticket un-skips it and fixes the selectors.
import { expect, test } from "@playwright/test";

test.fixme("J-3: home to the ledger, m|n, residual doubts and miles needed in 4 steps", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Confidence" }).click(); // step 1
  await expect(page.getByTestId("defeater-ledger")).toBeVisible(); // step 2: the ledger
  await expect(page.getByTestId("branch-mn").first()).toBeVisible(); // step 3: m|n per branch
  await expect(page.getByTestId("branch-residual-doubts").first()).toBeVisible();

  // step 4: miles needed (or why not attainable) for the serious-injury claims
  const serious = page.getByTestId("claim-miles-needed").filter({ hasText: /serious/i });
  await expect(serious.first()).toBeVisible();
});
