// S3 walking skeleton (T009): the stub page lists the shipped claims (T051 replaced the toy case); no serious or critical axe violations.
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test("stub page lists the shipped claims", async ({ page }) => {
  await page.goto("/skeleton/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  for (const id of ["G-top", "G-arch", "G-inservice", "G-monitor"]) {
    await expect(page.getByText(id, { exact: true })).toBeVisible();
  }
});

test("stub page has no serious or critical axe violations", async ({ page }) => {
  await page.goto("/skeleton/");
  const { violations } = await new AxeBuilder({ page }).analyze();
  const bad = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(bad.map((v) => v.id)).toEqual([]);
});
