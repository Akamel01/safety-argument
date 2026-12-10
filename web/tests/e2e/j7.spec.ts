// S3 J-7 (T137, US8 acceptance 1): a signed-out visit to /owner is redirected to sign-in in 1 step.
// test.fixme until the web auth client ticket (ticket 32) builds the redirect.
import { expect, test } from "@playwright/test";

test.fixme("J-7: a signed-out visit to /owner is redirected in 1 step", async ({ page }) => {
  await page.goto("/owner"); // step 1
  // the redirect lands on Papyrus sign-in and carries next=/owner (FR-041)
  await expect(page).toHaveURL(/sign-?in/);
  expect(new URL(page.url()).searchParams.get("next")).toBe("/owner");
});
