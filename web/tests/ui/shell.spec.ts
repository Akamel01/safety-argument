// T024 (S3, SC-003): the shared frame. Landmarks, skip link, nav at 720, disclaimer on every route, theme, focus ring.
import { expect, test, type Page } from "@playwright/test";

const DISCLAIMER = "This is an illustrative case on public data. It is not any company's safety case.";
const TOP = ["Home", "Argument", "Confidence", "Standards", "Methodology", "Sources"];
const ROUTES = ["/", "/argument/", "/argument/cae/", "/confidence/", "/methodology/", "/sources/", "/standards/"];

const size = (page: Page, width: number) => page.setViewportSize({ width, height: 800 });

test("shell: landmarks banner, navigation, main, contentinfo", async ({ page }) => {
  await size(page, 1280);
  await page.goto("/");
  await expect(page.getByRole("banner")).toHaveCount(1);
  await expect(page.getByRole("navigation", { name: "Main", exact: true })).toBeVisible();
  await expect(page.getByRole("main")).toHaveCount(1);
  await expect(page.getByRole("contentinfo")).toHaveCount(1);
});

test("shell: skip link is the first tab stop and jumps to main", async ({ page }) => {
  await size(page, 1280);
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
});

test("shell: TopNav has 6 items at 720 and up, and no Owner item in R1", async ({ page }) => {
  await size(page, 720);
  await page.goto("/");
  const top = page.getByRole("navigation", { name: "Main", exact: true });
  await expect(top).toBeVisible();
  await expect(top.getByRole("link")).toHaveText(TOP);
  await expect(page.getByRole("navigation", { name: "Main (phone)", exact: true })).toBeHidden();
  await expect(page.locator('a[href*="/owner"]')).toHaveCount(0);
});

test("shell: BottomNav has 5 items below 720, Standards under More", async ({ page }) => {
  await size(page, 719);
  await page.goto("/");
  const bar = page.getByRole("navigation", { name: "Main (phone)", exact: true });
  await expect(page.getByRole("navigation", { name: "Main", exact: true })).toBeHidden();
  await expect(bar.locator("ul.bar > li")).toHaveCount(5);
  await expect(bar.locator("ul.bar").getByRole("link")).toHaveText(["Home", "Argument", "Confidence", "Methodology"]);
  await expect(bar.getByRole("link", { name: "Standards" })).toHaveCount(0);
  await bar.getByRole("button", { name: "More", exact: true }).click();
  await expect(bar.getByRole("link", { name: "Standards", exact: true })).toBeVisible();
  await expect(bar.getByRole("link", { name: "Sources", exact: true })).toBeVisible();
  await expect(bar.getByRole("link", { name: /Owner/ })).toHaveCount(0);
});

test("shell: the disclaimer footer is on every route", async ({ page }) => {
  for (const route of ROUTES) {
    await page.goto(route);
    await expect(page.getByRole("contentinfo"), route).toContainText(DISCLAIMER);
  }
});

test("shell: light and dark follow prefers-color-scheme, from the generated tokens", async ({ page }) => {
  const bg = async (scheme: "light" | "dark") => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/");
    return page.evaluate(() => {
      const probe = document.createElement("div");
      probe.style.background = "var(--color-bg-page)";
      document.body.append(probe);
      const token = getComputedStyle(probe).backgroundColor;
      probe.remove();
      return { body: getComputedStyle(document.body).backgroundColor, token, scheme: getComputedStyle(document.documentElement).colorScheme };
    });
  };
  const light = await bg("light");
  const dark = await bg("dark");
  expect(light.token, "--color-bg-page comes from web/styles/tokens.css").not.toBe("rgba(0, 0, 0, 0)");
  expect(light.body).toBe(light.token);
  expect(dark.body).toBe(dark.token);
  expect(light.body).not.toBe(dark.body);
  expect(light.scheme).toBe("light");
  expect(dark.scheme).toBe("dark");
});

test("shell: Source Serif 4 and Hanken Grotesk are self-hosted and load", async ({ page }) => {
  const external: string[] = [];
  page.on("request", (r) => {
    if (!r.url().startsWith("http://localhost")) external.push(r.url());
  });
  await page.goto("/");
  const loaded = await page.evaluate(async () => {
    const a = await document.fonts.load('500 16px "Source Serif 4"');
    const b = await document.fonts.load('400 16px "Hanken Grotesk"');
    return [a.length, b.length];
  });
  expect(loaded).toEqual([1, 1]);
  expect(external).toEqual([]);
});

test("shell: focus ring is visible on a nav link", async ({ page }) => {
  await size(page, 1280);
  await page.goto("/");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab"); // brand link
  await page.keyboard.press("Tab"); // first nav link
  const ring = await page.evaluate(() => {
    const s = getComputedStyle(document.activeElement as Element);
    return { style: s.outlineStyle, width: s.outlineWidth, offset: s.outlineOffset };
  });
  expect(ring).toEqual({ style: "solid", width: "3px", offset: "3px" });
});
