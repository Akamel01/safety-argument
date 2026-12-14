// S3 J-8 (T105, T119, US5, FR-047, SC-016): from home to the Standards view in 2 steps, one matrix per standard.
// On a phone the Standards item sits under More (navigation.md): opening More is part of step 2, the same step as choosing the item.
import { expect, test } from "@playwright/test";
import { copy } from "../../copy";

test("J-8: home to Standards in 2 steps, one matrix per standard", async ({ page }) => {
  await page.goto("/"); // step 1
  const more = page.getByRole("button", { name: copy["common.nav.more"].text });
  if (await more.isVisible()) await more.click(); // phone: the menu that holds Standards
  await page.getByRole("link", { name: copy["common.nav.standards"].text, exact: true }).click(); // step 2
  await expect(page.getByTestId("standards-matrix").first()).toBeVisible();
  // one matrix per standard in scope (FR-047): eleven
  await expect(page.getByTestId("standards-matrix")).toHaveCount(11);
  await expect(page.getByTestId("standards-notice")).toBeVisible(); // the illustrative-trace notice
});
