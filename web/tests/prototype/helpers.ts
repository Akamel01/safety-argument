// Shared helpers for the U6 prototype tests: click-only navigation and a step budget.
import { expect, type Page } from "@playwright/test";

export const DISCLAIMER = "This is an illustrative case on public data. It is not any company's safety case.";

/** Counts steps (goto, click, read) against a journey's optimal step count (flows.md). */
export function budget(max: number) {
  let n = 0;
  return {
    step: () => {
      n += 1;
    },
    done: () => expect(n, `steps used (optimal ${max})`).toBeLessThanOrEqual(max),
  };
}

/** Choose a nav item by clicking: TopNav at 720 and up, BottomNav (with More) below. One step. */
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
