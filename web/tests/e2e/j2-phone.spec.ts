// S3 J-2 (T087, US2, FR-028, SC-016): at 375x667 and at 1280x800 (the two project viewports) the first viewport shows
// what the case is, the framed top-claim status, the results line and the disclaimer without scrolling, and J-2 takes
// 2 steps (1 is a read).
import { expect, test } from "@playwright/test";
import { copy } from "../../copy";
import { DISCLAIMER, journey } from "../prototype/helpers";

test("J-2 first viewport needs no scrolling", async ({ page }, testInfo) => {
  const { width, height } = testInfo.project.use.viewport!;
  const j = await journey(page, 2, { reads: 1 });
  await j.goto("/"); // J-2.1
  const bottomNav = page.getByRole("navigation", { name: "Main (phone)", exact: true });
  const usable = height - ((await bottomNav.isVisible()) ? ((await bottomNav.boundingBox())?.height ?? 0) : 0);
  const main = page.locator("main");
  for (const el of [
    main.getByRole("heading", { level: 1 }),
    main.getByText(copy["home.what"].text), // what the case is
    main.getByText(/Top claim: \w+\. \d+ of \d+ branches are deliberately undeveloped\./), // the framed status
    main.getByText(/Developed branch: \d+ of \d+ claims supported; \d+ unsupported; \d+ defeated\./), // the results line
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
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `no horizontal scroll at ${width}`).toBe(true);
  j.done();
});
