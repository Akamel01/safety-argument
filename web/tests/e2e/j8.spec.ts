// S3 J-8 (T105, US5, FR-047, SC-016): from home to the Standards view in 2 steps, one matrix per standard.
// test.fixme until the standards screen ticket builds the view and fixes the selectors.
import { expect, test } from "@playwright/test";

test.fixme("J-8: home to Standards in 2 steps, one matrix per standard", async ({ page }) => {
  await page.goto("/"); // step 1
  await page.getByRole("link", { name: "Standards" }).click(); // step 2
  await expect(page.getByTestId("standards-matrix").first()).toBeVisible();
  // one matrix per standard in scope (FR-047): eleven
  await expect(page.getByTestId("standards-matrix")).toHaveCount(11);
  await expect(page.getByTestId("standards-notice")).toBeVisible(); // the illustrative-trace notice
});
