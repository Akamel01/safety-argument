// S3 T120 (SC-003): every public route has zero serious or critical axe violations at 375x667 and 1280x800 (the project
// viewports), and a keyboard user tabs through the view switch, every claim node and the detail panel with a visible focus ring.
// Runs against the plain build (guest pages only).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

type Snap = { elements: { id: string; type: string }[] };
const SNAP: Snap = JSON.parse(readFileSync(join(process.cwd(), "data/snapshot.json"), "utf8"));
const CLAIMS = SNAP.elements.filter((e) => e.type === "claim").map((e) => e.id);
const ROUTES = ["/", "/argument/", "/argument/cae/", `/claims/${CLAIMS[1]}/`, "/confidence/", "/methodology/", "/sources/", "/standards/"];

for (const route of ROUTES) {
  test(`a11y-all.axe ${route}`, async ({ page }) => {
    await page.goto(route);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    const bad = violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]);
  });
}

for (const route of ["/argument/", "/argument/cae/"]) {
  test(`a11y-all.tab-order ${route}: view switch, every claim node, then the detail panel, each with a focus ring`, async ({ page }) => {
    await page.goto(`${route}?claim=${CLAIMS[1]}`);
    await expect(page.getByRole("status")).toContainText(/(GSN|CAE) view/); // hydrated: the Show more buttons have been measured
    await expect(page.locator(`.tree a[data-claim-id="${CLAIMS[1]}"][aria-current="true"]`)).toBeAttached(); // the selection has arrived
    const expected = await page.evaluate(() => {
      const vis = (e: Element) => (e as HTMLElement).offsetParent !== null;
      const pick = (sel: string) => [...document.querySelectorAll(sel)].filter(vis);
      const sw = pick("nav[aria-label='Argument view'] a");
      const jump = pick("a.jump"); // phone only: skips the tree to the detail panel
      const tree = pick(".tree a[href], .tree button");
      const panel = pick("[data-panel] a[href], [data-panel] button, [data-panel] [tabindex='0']");
      return { n: [sw.length, tree.length, panel.length], all: [...sw, ...jump, ...tree, ...panel].map((e) => e.outerHTML) };
    });
    const [nSwitch, nTree, nPanel] = expected.n;
    expect(nSwitch).toBe(2);
    expect(nTree, "every claim node is a stop").toBeGreaterThanOrEqual(CLAIMS.length);
    expect(nPanel).toBeGreaterThanOrEqual(1);
    await page.locator("nav[aria-label='Argument view'] a").first().focus();
    for (let i = 0; i < expected.all.length; i++) {
      if (i > 0) await page.keyboard.press("Tab");
      const got = await page.evaluate(() => {
        const el = document.activeElement as HTMLElement;
        const cs = getComputedStyle(el);
        return { html: el.outerHTML, style: cs.outlineStyle, width: parseFloat(cs.outlineWidth) };
      });
      expect(got.html, `tab stop ${i}`).toBe(expected.all[i]);
      expect(got.style, `focus ring at stop ${i}`).not.toBe("none");
      expect(got.width, `focus ring width at stop ${i}`).toBeGreaterThanOrEqual(2);
    }
  });
}
