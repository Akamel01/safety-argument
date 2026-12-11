// S3 J-2 (T087, US2, FR-028, SC-016): at 375x667 and at 1280x800 the first viewport shows what the case is, the framed
// top-claim status, the results line and the disclaimer without scrolling, and J-2 takes 2 steps (1 is a read).
import { expect, test } from "@playwright/test";
import { DISCLAIMER, journey } from "../prototype/helpers";

for (const [w, h] of [[375, 667], [1280, 800]]) {
  test(`J-2 first viewport at ${w}x${h} needs no scrolling`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    const j = await journey(page, 2, { reads: 1 });
    await j.goto("/"); // J-2.1
    const bottomNav = page.getByRole("navigation", { name: "Main (phone)", exact: true });
    const usable = h - ((await bottomNav.isVisible()) ? ((await bottomNav.boundingBox())?.height ?? 0) : 0);
    const main = page.locator("main");
    for (const el of [
      main.getByRole("heading", { level: 1 }),
      main.locator("p.what"), // what the case is
      main.getByText(/Top claim: \w+\. \d+ of \d+ branches are deliberately undeveloped\./), // the framed status
      main.getByText(/Developed branch: \d+ of \d+ claims supported/), // the results line
      main.getByText(DISCLAIMER),
      main.getByRole("link", { name: "Open the argument" }),
    ]) {
      await expect(el).toBeVisible();
      // boundingBox does not wait, and hydration may swap the prerendered nodes: poll until it measures
      await expect
        .poll(async () => { const b = await el.boundingBox(); return b ? b.y + b.height : Infinity; }, { message: "element on first screen" })
        .toBeLessThanOrEqual(usable);
    }
    // J-2.2 is the read: no horizontal scroll either
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    j.done();
  });
}
