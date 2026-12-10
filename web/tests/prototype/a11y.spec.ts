// Axe over all 12 routes in their ideal state: no serious or critical violations (same bar as the skeleton test).
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const ROUTES = [
  "/", "/argument/", "/argument/cae/", "/claims/G-phx-any/", "/confidence/", "/methodology/", "/sources/",
  "/standards/", "/owner/", "/owner/runs/fx-run-0003/", "/owner/draft/", "/owner/callback/",
];

for (const route of ROUTES) {
  test(`prototype.axe ${route}`, async ({ page }) => {
    await page.goto(route);
    await expect(page.locator("[data-cell]")).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).analyze();
    const bad = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
  });
}
