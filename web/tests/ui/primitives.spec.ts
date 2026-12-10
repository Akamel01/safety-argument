// T032 (S3, FR-015, FR-022, SC-003): the UI primitives, every state components.md defines, on the dev-only gallery.
// Needs a build with NEXT_PUBLIC_GALLERY=1 (npm run build:proto sets it). Test names: primitives.<Component>.<state>.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

const g = (page: Page, id: string) => page.locator(`[data-g="${id}"]`);
const css = (l: Locator, prop: string) => l.evaluate((el, p) => getComputedStyle(el).getPropertyValue(p), prop);
const height = async (l: Locator) => (await l.boundingBox())!.height;
// keyboard modality first, so a programmatic focus() counts as :focus-visible
const kbFocus = async (page: Page, l: Locator) => {
  await page.keyboard.press("Shift");
  await l.focus();
};
async function ring(page: Page, l: Locator) {
  await kbFocus(page, l);
  expect(await css(l, "outline-width")).toBe("3px");
  expect(await css(l, "outline-style")).not.toBe("none");
}

test.beforeEach(async ({ page }) => {
  await page.goto("/gallery/");
});

for (const v of ["primary", "secondary", "ghost"]) {
  test(`primitives.Button.default.${v}`, async ({ page }) => {
    const b = g(page, `Button.${v}`).getByRole("button");
    await expect(b).toBeVisible();
    await expect(b).toHaveText(/\S/);
    expect(await height(b)).toBeGreaterThanOrEqual(44);
  });
}
test("primitives.Button.hover", async ({ page }) => {
  const b = g(page, "Button.primary").getByRole("button");
  await b.hover();
  await expect.poll(() => css(b, "filter")).not.toBe("none");
  expect(await css(b, "transition-property")).not.toBe("all");
});
test("primitives.Button.focus-visible", async ({ page }) => ring(page, g(page, "Button.primary").getByRole("button")));
test("primitives.Button.active", async ({ page }) => {
  const b = g(page, "Button.primary").getByRole("button");
  const before = (await b.boundingBox())!;
  await page.mouse.move(before.x + before.width / 2, before.y + before.height / 2);
  await page.mouse.down();
  expect(await b.boundingBox()).toEqual(before);
  await page.mouse.up();
});
test("primitives.Button.disabled", async ({ page }) => {
  const w = g(page, "Button.disabled");
  const b = w.getByRole("button");
  await expect(b).toHaveAttribute("aria-disabled", "true");
  const reason = w.locator("[data-reason]");
  await expect(reason).toBeVisible();
  await expect(reason).toHaveText(/\S/);
  const id = await reason.getAttribute("id");
  await expect(b).toHaveAttribute("aria-describedby", id!);
  await b.click({ force: true });
  await expect(g(page, "clicks")).toHaveText("0");
  await g(page, "Button.primary").getByRole("button").click();
  await expect(g(page, "clicks")).toHaveText("1");
});
test("primitives.Button.loading", async ({ page }) => {
  const w = g(page, "Button.loading");
  const b = w.getByRole("button");
  await expect(b).toHaveText(/\S/);
  await expect(b).toHaveAttribute("aria-busy", "true");
  await expect(b).toHaveAttribute("aria-disabled", "true");
  const mark = w.getByRole("status");
  await expect(mark).toBeVisible();
  expect(["developing", "waiting"]).toContain(await mark.getAttribute("data-mark"));
  const order = await w.evaluate((el) => {
    const s = el.querySelector("[role=status]")!;
    const btn = el.querySelector("button")!;
    return !!(s.compareDocumentPosition(btn) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
  expect(order, "the mark precedes the button").toBe(true);
});

test("primitives.Link.default", async ({ page }) => {
  const a = g(page, "Link.external").getByRole("link");
  await expect(a).toHaveAttribute("href", /^https:/);
  expect(await css(a, "text-decoration-line")).toContain("underline");
  await expect(a.locator("svg[aria-hidden=true]")).toHaveCount(1);
  await expect(a.locator(".vh")).toHaveText(/opens source/);
});
test("primitives.Link.hover", async ({ page }) => {
  const a = g(page, "Link.external").getByRole("link");
  const before = await css(a, "text-decoration-thickness");
  await a.hover();
  await expect.poll(() => css(a, "text-decoration-thickness")).not.toBe(before);
});
test("primitives.Link.focus-visible", async ({ page }) => ring(page, g(page, "Link.external").getByRole("link")));
test("primitives.Link.internal", async ({ page }) => {
  const a = g(page, "Link.internal").getByRole("link");
  await expect(a).toHaveAttribute("href", /^\//);
  await expect(a.locator("svg")).toHaveCount(0);
});

for (const v of ["plain", "results", "section"]) {
  test(`primitives.Card.default.${v}`, async ({ page }) => {
    const c = g(page, `Card.${v}`).locator(".card").first();
    await expect(c).toBeVisible();
    expect(await css(c, "border-top-left-radius")).toBe("20px");
    expect(await css(c, "padding-top")).toBe("20px");
  });
}
test("primitives.Card.link", async ({ page }) => {
  const a = g(page, "Card.link").getByRole("link");
  await expect(a).toHaveCount(1);
  await expect(g(page, "Card.link").locator("a a")).toHaveCount(0);
  await ring(page, a);
  const bg = await css(a, "background-color");
  await a.hover();
  await expect.poll(() => css(a, "background-color")).not.toBe(bg);
});

const NOTICE = { info: ["status", /Information/], caution: ["status", /Caution/], error: ["alert", /Error/] } as const;
for (const [v, [role, word]] of Object.entries(NOTICE)) {
  test(`primitives.Notice.${v}`, async ({ page }) => {
    const n = g(page, `Notice.${v}`).getByRole(role);
    await expect(n).toBeVisible();
    await expect(n.locator("svg[aria-hidden=true]")).toHaveCount(1);
    expect(await n.textContent()).toMatch(word);
  });
}
test("primitives.Notice.action", async ({ page }) => {
  const b = g(page, "Notice.caution").getByRole("button");
  await ring(page, b);
  expect(await height(b)).toBeGreaterThanOrEqual(44);
});

test("primitives.Notice.action.hover", async ({ page }) => {
  const b = g(page, "Notice.caution").getByRole("button");
  await b.hover();
  await expect.poll(() => css(b, "filter")).not.toBe("none");
});
test("primitives.Notice.action.active", async ({ page }) => {
  const b = g(page, "Notice.caution").getByRole("button");
  await b.scrollIntoViewIfNeeded();
  const before = (await b.boundingBox())!;
  await page.mouse.move(before.x + before.width / 2, before.y + before.height / 2);
  await page.mouse.down();
  await expect.poll(() => css(b, "filter")).toContain("0.94");
  expect(await b.boundingBox()).toEqual(before);
  await page.mouse.up();
});
test("primitives.Link.active", async ({ page }) => {
  const a = g(page, "Link.external").getByRole("link");
  await a.scrollIntoViewIfNeeded();
  const before = await css(a, "color");
  const box = (await a.boundingBox())!;
  await page.mouse.move(box.x + 2, box.y + box.height / 2);
  await page.mouse.down();
  await expect.poll(() => css(a, "color")).not.toBe(before);
  await page.mouse.up();
});
test("primitives.ErrorState.loading", async ({ page }) => {
  const e = g(page, "ErrorState.retrying").getByRole("alert");
  await expect(e.getByRole("button")).toHaveAttribute("aria-busy", "true");
  await expect(e.getByRole("button")).toHaveAttribute("aria-disabled", "true");
  await expect(e.locator("[role=status][data-mark=waiting]")).toBeVisible();
  await expect(e.getByRole("button")).toHaveText("Reload");
});

test("primitives.EmptyState.default", async ({ page }) => {
  const e = g(page, "EmptyState");
  await expect(e).toContainText(/\S{3,}/);
  expect(await e.getByRole("button").or(e.getByRole("link")).count()).toBe(1);
  await expect(e).not.toHaveText(/^\s*No data\s*$/);
});
for (const v of ["network", "notfound", "failed", "denied"]) {
  test(`primitives.ErrorState.${v}`, async ({ page }) => {
    const e = g(page, `ErrorState.${v}`).getByRole("alert");
    await expect(e).toBeVisible();
    await expect(e).toContainText(/\S{3,}/);
    expect(await e.getByRole("button").or(e.getByRole("link")).count()).toBe(1);
  });
}
test("primitives.ErrorState.network-reload", async ({ page }) => {
  await expect(g(page, "ErrorState.network").getByRole("button", { name: "Reload" })).toBeVisible();
});
test("primitives.OfflineBanner.default", async ({ page }) => {
  const o = g(page, "OfflineBanner");
  await expect(o.getByRole("status").first()).toContainText("You are offline");
  expect(await css(o.locator(".offline"), "position")).toBe("sticky");
  await expect(o.locator("[data-mark=waiting]")).toHaveCount(1);
});

const MARKS = ["idle", "loading", "thinking", "reading", "searching", "waiting", "developing", "done"];
for (const m of MARKS) {
  test(`primitives.LivingMarkStatus.${m}`, async ({ page }) => {
    const s = g(page, `LivingMarkStatus.${m}`).getByRole("status");
    await expect(s).toHaveAttribute("data-mark", m);
    await expect(s.locator("img")).toHaveAttribute("src", "/brand/mark.svg");
    expect(await s.locator("img").evaluate((i) => i.getBoundingClientRect().width)).toBe(20);
    const label = s.locator("[data-label]");
    await expect(label).toBeVisible();
    await expect(label).toHaveText(/\S/);
    // static frame: nothing animates, with or without reduced motion
    for (const rm of ["no-preference", "reduce"] as const) {
      await page.emulateMedia({ reducedMotion: rm });
      expect(await css(s, "animation-name")).toBe("none");
      expect(await css(s.locator("img"), "animation-name")).toBe("none");
    }
  });
}

const CLAIM: Record<string, string> = {
  supported: "Supported",
  unsupported: "Unsupported",
  defeated: "Defeated",
  "too-close-to-call": "Too close to call",
  undeveloped: "Undeveloped",
};
for (const [v, word] of Object.entries(CLAIM)) {
  test(`primitives.ClaimStatusBadge.${v}`, async ({ page }) => {
    const b = g(page, `ClaimStatusBadge.${v}`);
    await expect(b.getByText(word, { exact: true })).toBeVisible();
    await expect(b.locator("svg[aria-hidden=true]")).toHaveCount(1);
  });
}
test("primitives.ClaimStatusBadge.loading", async ({ page }) => {
  const b = g(page, "ClaimStatusBadge.loading");
  await expect(b.getByText("Status loading")).toBeVisible();
  expect(await css(b.locator(".claim-badge"), "border-top-style")).toBe("dashed");
});
test("primitives.ClaimStatusBadge.error", async ({ page }) => {
  await expect(g(page, "ClaimStatusBadge.error").getByText("Status unavailable")).toBeVisible();
});
const DEFEATER: Record<string, string> = { eliminated: "Eliminated", open: "Open", residual: "Residual" };
for (const [v, word] of Object.entries(DEFEATER)) {
  test(`primitives.DefeaterStatusChip.${v}`, async ({ page }) => {
    const c = g(page, `DefeaterStatusChip.${v}`);
    await expect(c.getByText(word, { exact: true })).toBeVisible();
    await expect(c.locator("svg[aria-hidden=true]")).toHaveCount(1);
  });
}
test("primitives.MnCount.long-form", async ({ page }) => {
  const m = g(page, "MnCount.some");
  await expect(m.locator(".vh")).toHaveText("Baconian confidence 2|3: 2 eliminated out of 3 identified defeaters");
  await expect(m).toContainText("2|3");
  expect(await css(m.locator(".mn"), "font-family")).toContain("Geist Mono");
  await expect(m.locator("progress, [role=progressbar], [role=meter]")).toHaveCount(0);
  expect(await m.textContent()).not.toContain("%");
});
test("primitives.MnCount.zero", async ({ page }) => {
  await expect(g(page, "MnCount.zero").locator(".vh")).toContainText("no defeaters identified");
});
test("primitives.SourceLink.default", async ({ page }) => {
  const s = g(page, "SourceLink.primary");
  await expect(s).toContainText("Kusano");
  await expect(s.locator("[data-locator]")).toHaveText(/\S/);
  await expect(s.getByRole("link")).toHaveAttribute("href", /^https:/);
  await expect(s.getByText("secondary", { exact: true })).toHaveCount(0);
});
test("primitives.SourceLink.secondary", async ({ page }) => {
  await expect(g(page, "SourceLink.secondary").getByText("secondary", { exact: true })).toBeVisible();
});

test("primitives.gallery.targets-and-overflow", async ({ page }) => {
  for (const b of await page.locator("main button, main a.btn").all()) expect(await height(b)).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
});
for (const scheme of ["light", "dark"] as const) {
  test(`primitives.gallery.axe.${scheme}`, async ({ page }) => {
    // reduced motion: the scheme switch would otherwise start the .card-link background-color transition and axe reads the mid-blend (#64)
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    const r = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
  });
}
