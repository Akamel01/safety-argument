// S3 T123 (SC-013, WCAG 1.4.10): at 320x568 no public route scrolls horizontally. Runs once per browser, on the phone project.
import { expect, test } from "@playwright/test";

const ROUTES = ["/", "/argument/", "/argument/cae/", "/claims/G-top/", "/confidence/", "/methodology/", "/sources/", "/standards/"];

test.use({ viewport: { width: 320, height: 568 } });

for (const route of ROUTES) {
  test(`reflow ${route} has no horizontal page scroll at 320x568`, async ({ page }, info) => {
    test.skip(!/-mobile$|-ios$/.test(info.project.name), "one phone project per browser is enough");
    await page.goto(route);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
}
