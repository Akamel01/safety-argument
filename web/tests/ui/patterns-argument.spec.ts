// T038 (S3, FR-029, FR-033, SC-003): the argument patterns (ArgumentTree, DetailPanel, ViewSwitch) on the dev-only gallery.
// Needs a build with NEXT_PUBLIC_GALLERY=1 (npm run build:proto sets it). Pages: /gallery/argument/ (GSN) and /gallery/argument/cae/.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { box } from "../box";

const GSN = "/gallery/argument/";
const CAE = "/gallery/argument/cae/";
// the fixture's claim ids in nested-list document order (depth first, supportedBy order)
const IDS = [
  "G-top", "G-arch", "G-behav", "G-inservice",
  "G-phx-any", "G-phx-airbag", "G-phx-serious", "G-sf-any", "G-sf-airbag", "G-sf-serious", "G-la-any", "G-la-airbag", "G-la-serious",
  "G-monitor",
];
const SECTIONS = ["Acceptance criterion", "Evidence", "Results per benchmark spread", "Defeaters", "Miles needed", "Context", "Assumptions", "Justifications"];

const link = (page: Page, id: string) => page.locator(`.tree a[data-claim-id="${id}"]`);
const live = (page: Page) => page.getByRole("status");
const narrow = (page: Page) => page.viewportSize()!.width <= 719;

test("patterns-argument.tab-order: view switch, then each claim node, then the detail panel, each with a focus ring", async ({ page }) => {
  await page.goto(`${GSN}?claim=G-phx-any`);
  await expect(live(page)).toContainText("GSN view"); // hydrated: the Show more buttons have been measured
  const expected = await page.evaluate(() => {
    const vis = (e: Element) => (e as HTMLElement).offsetParent !== null;
    const pick = (sel: string) => [...document.querySelectorAll(sel)].filter(vis);
    const sw = pick("nav[aria-label='Argument view'] a");
    const tree = pick(".tree a[href], .tree button");
    const panel = pick("[data-panel] a[href], [data-panel] button, [data-panel] [tabindex='0']");
    return { n: [sw.length, tree.length, panel.length], all: [...sw, ...tree, ...panel].map((e) => e.outerHTML) };
  });
  const [nSwitch, nTree, nPanel] = expected.n;
  expect(nSwitch).toBe(2);
  expect(nTree, "every claim node is a stop, plus the toggles").toBeGreaterThanOrEqual(IDS.length);
  expect(nPanel, "links and the scroll region of the panel").toBeGreaterThanOrEqual(3);
  await page.locator("nav[aria-label='Argument view'] a").first().focus();
  for (let i = 0; i < expected.all.length; i++) {
    if (i > 0) await page.keyboard.press("Tab");
    const got = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement;
      const cs = getComputedStyle(el);
      return { html: el.outerHTML, ring: cs.outlineWidth, style: cs.outlineStyle };
    });
    expect(got.html, `tab stop ${i}`).toBe(expected.all[i]);
    expect(got.style, `focus ring at stop ${i}`).not.toBe("none");
    expect(got.ring).toBe("3px");
  }
});

test("patterns-argument.selected: aria-current on the selected claim, scrolled into view", async ({ page }) => {
  await page.goto(`${GSN}?claim=G-la-serious`);
  const a = link(page, "G-la-serious");
  await expect(a).toHaveAttribute("aria-current", "true");
  await expect(page.locator(".tree [aria-current=true]")).toHaveCount(1);
  await expect.poll(async () => {
    const b = (await box(a));
    const vh = page.viewportSize()!.height;
    return b.y + b.height > 0 && b.y < vh;
  }).toBe(true);
  expect((await a.evaluate((el) => getComputedStyle(el).fontWeight))).toBe("600");
});

test("patterns-argument.unknown-claim: an unknown ?claim= is ignored and the panel prompts", async ({ page }) => {
  await page.goto(`${GSN}?claim=nope`);
  await expect(page.locator(".tree [aria-current=true]")).toHaveCount(0);
  await expect(page.locator("[data-panel]")).toContainText("No claim is selected");
});

test("patterns-argument.undeveloped: undeveloped branches are collapsed and marked with word and icon", async ({ page }) => {
  await page.goto(GSN);
  for (const id of ["G-arch", "G-behav", "G-monitor"]) {
    const li = page.locator(`.tree li:has(> .node a[data-claim-id="${id}"])`);
    await expect(li.locator(".node").first()).toContainText("Undeveloped");
    await expect(li.locator(".node svg").first()).toBeVisible();
    await expect(li.locator("ul")).toHaveCount(0);
    await expect(li.locator("button[aria-controls]")).toHaveCount(0);
  }
  const dev = page.locator('.tree li:has(> .node a[data-claim-id="G-inservice"])');
  const toggle = dev.locator("> .node button[aria-controls]");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(link(page, "G-phx-any")).toBeVisible();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(link(page, "G-phx-any")).toBeHidden();
  await toggle.click();
  await expect(link(page, "G-phx-any")).toBeVisible();
});

test("patterns-argument.clamp: node text clamps at six lines on a phone with Show more; ids never truncate", async ({ page }) => {
  await page.goto(GSN);
  const li = page.locator('.tree li:has(> .node a[data-claim-id="G-la-serious"])');
  const text = li.locator("> .node .clamp");
  const more = li.locator("> .node button[data-more]");
  const id = li.locator("> .node a .id");
  await expect(id).toHaveText("G-la-serious");
  expect(await id.evaluate((el) => getComputedStyle(el).textOverflow !== "ellipsis" && el.getBoundingClientRect().right <= document.documentElement.clientWidth)).toBe(true);
  if (!narrow(page)) {
    await expect(page.locator(".tree button[data-more]:visible")).toHaveCount(0);
    return;
  }
  const lines = async () => text.evaluate((el) => el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight));
  await expect(more).toBeVisible();
  await expect(more).toHaveText("Show more");
  await expect(more).toHaveAttribute("aria-expanded", "false");
  expect(await lines()).toBeLessThanOrEqual(6.01);
  await more.click();
  await expect(more).toHaveText("Show less");
  await expect(more).toHaveAttribute("aria-expanded", "true");
  expect(await lines()).toBeGreaterThan(6.5);
});

test("patterns-argument.announce: selecting a claim and switching view speak through the polite live region", async ({ page }) => {
  await page.goto(GSN);
  await expect(live(page)).toHaveAttribute("aria-live", "polite");
  await expect(live(page)).toContainText("GSN view");
  await link(page, "G-phx-serious").click();
  await expect(live(page)).toContainText("G-phx-serious");
  await expect(live(page)).toContainText("Unsupported");
  await expect(page).toHaveURL(/\?claim=G-phx-serious$/);
  await expect(link(page, "G-phx-serious")).toHaveAttribute("aria-current", "true");
  await expect(page.locator("[data-panel] h2")).toBeFocused();
  await expect(page.locator("[data-panel] h2")).toContainText("G-phx-serious");

  const sw = page.locator("nav[aria-label='Argument view']");
  await expect(sw.getByRole("link", { name: "GSN view" })).toHaveAttribute("aria-current", "page");
  await expect(sw.getByRole("link", { name: "CAE view" })).toHaveAttribute("href", `${CAE}?claim=G-phx-serious`);
  await sw.getByRole("link", { name: "CAE view" }).click();
  await expect(page).toHaveURL(new RegExp(`${CAE}\\?claim=G-phx-serious$`));
  await expect(live(page)).toContainText("CAE view");
  await expect(link(page, "G-phx-serious")).toHaveAttribute("aria-current", "true");
  await expect(sw.getByRole("link", { name: "CAE view" })).toHaveAttribute("aria-current", "page");
  await expect(sw.getByRole("link", { name: "GSN view" })).toHaveAttribute("href", `${GSN}?claim=G-phx-serious`);
});

for (const [name, path] of [["gsn", GSN], ["cae", CAE]] as const) {
  test(`patterns-argument.reading-order.${name}: claim ids follow the nested-list document order`, async ({ page }) => {
    await page.goto(path);
    const ids = await page.locator(".tree a[data-claim-id]").evaluateAll((els) => els.map((e) => e.getAttribute("data-claim-id")));
    expect(ids).toEqual(IDS);
    // nesting is real <ul><li>, not role=tree; a child list sits inside its parent's <li>
    expect(await page.locator(".tree [role=tree]").count()).toBe(0);
    expect(await page.locator('.tree li:has(> .node a[data-claim-id="G-top"]) ul li:has(> .node a[data-claim-id="G-phx-any"])').count()).toBe(1);
    const blocks = await page.locator(".tree .tag").allTextContents();
    if (name === "cae") {
      expect(blocks.length).toBeGreaterThan(0);
      for (const b of blocks) expect(b).toMatch(/^Block type: /);
    } else expect(blocks).toEqual([]);
  });
}

test("patterns-argument.indent-cap: five levels indent, deeper levels keep the connector line and stop indenting", async ({ page }) => {
  await page.goto("/gallery/argument/deep/");
  await expect(page.locator('.tree a[data-claim-id="G-d8"]')).toBeVisible();
  const x = await page.evaluate(() => [1, 2, 3, 4, 5, 6, 7, 8].map((n) => document.querySelector(`.tree a[data-claim-id="G-d${n}"]`)!.closest(".node")!.getBoundingClientRect().x));
  for (let n = 1; n <= 5; n++) expect(x[n], `level ${n + 1} is indented`).toBeGreaterThan(x[n - 1]);
  expect(x[6]).toBeCloseTo(x[5], 0);
  expect(x[7]).toBeCloseTo(x[5], 0);
  const deepest = page.locator('.tree li:has(> .node a[data-claim-id="G-d8"])').locator("xpath=parent::ul");
  expect(await deepest.evaluate((el) => getComputedStyle(el).borderLeftWidth)).not.toBe("0px");
});

test("patterns-argument.detail-panel: sections in the specified order, each defeater its own assertion", async ({ page }) => {
  await page.goto(`${GSN}?claim=G-phx-any`);
  const panel = page.locator("[data-panel]");
  await expect(panel.locator("h2")).toContainText("G-phx-any");
  await expect(panel.getByRole("link", { name: /claim page/i })).toHaveAttribute("href", "/claims/G-phx-any/");
  expect(await panel.locator("h3").allTextContents()).toEqual(SECTIONS);
  await expect(panel.locator("[data-section=evidence] a[href^='https:']")).toHaveCount(2);
  await expect(panel.locator("[data-section=results] tbody tr")).toHaveCount(3);
  const defeaters = panel.locator("[data-section=defeaters] li");
  await expect(defeaters).toHaveCount(2);
  for (const d of await defeaters.all()) {
    await expect(d.locator(".id")).toHaveText(/^D-/);
    await expect(d.locator("[data-status]")).toHaveText(/Eliminated|Open|Residual/);
  }
});

test("patterns-argument.undeveloped-panel: an undeveloped claim says so instead of showing sections", async ({ page }) => {
  await page.goto(`${GSN}?claim=G-arch`);
  await expect(page.locator("[data-panel]")).toContainText("undeveloped on purpose");
  await expect(page.locator("[data-panel] h3")).toHaveCount(0);
});

for (const [name, path] of [["gsn", GSN], ["cae", CAE]] as const) {
  test(`patterns-argument.a11y.${name}: no axe violations`, async ({ page }) => {
    await page.goto(`${path}?claim=G-phx-any`);
    await expect(link(page, "G-phx-any")).toHaveAttribute("aria-current", "true");
    const r = await new AxeBuilder({ page }).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(" ")}`)).toEqual([]);
  });
}
