// Shared helpers for the U6 prototype tests: click-only navigation and a real step count.
import { expect, type Page } from "@playwright/test";

export const DISCLAIMER = "This is an illustrative case on public data. It is not any company's safety case.";

/**
 * Counts what the test really does: every goto and every click event the page receives (Playwright's click and
 * check dispatch real clicks). Reads are not actions, so the budget is the journey's optimal step count minus its read steps.
 */
export async function journey(page: Page, optimal: number, opts: { reads?: number; extra?: number } = {}) {
  let gotos = 0;
  let clicks = 0;
  await page.exposeFunction("__countClick", () => {
    clicks += 1;
  });
  await page.addInitScript(() => {
    document.addEventListener("click", () => (window as unknown as { __countClick: () => void }).__countClick(), true);
  });
  return {
    goto: async (url: string) => {
      gotos += 1;
      await page.goto(url);
    },
    /** Fails if the journey used more gotos plus clicks than optimal steps minus reads, plus a stated extra. */
    done: () => expect(gotos + clicks, `gotos ${gotos} + clicks ${clicks} (budget ${optimal - (opts.reads ?? 0) + (opts.extra ?? 0)})`).toBeLessThanOrEqual(optimal - (opts.reads ?? 0) + (opts.extra ?? 0)),
  };
}

/** The phone BottomNav keeps Standards under More: one extra tap that flows.md does not count. */
export const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1280) < 720;

/** Choose a nav item by clicking: TopNav at 720 and up, BottomNav (with More) below. */
export async function nav(page: Page, name: string) {
  const top = page.getByRole("navigation", { name: "Main", exact: true });
  if (await top.isVisible()) {
    await top.getByRole("link", { name, exact: true }).click();
    return;
  }
  const bottom = page.getByRole("navigation", { name: "Main (phone)", exact: true });
  const direct = bottom.getByRole("link", { name, exact: true });
  if (!(await direct.count())) await bottom.getByRole("button", { name: "More", exact: true }).click();
  await bottom.getByRole("link", { name, exact: true }).click();
}
