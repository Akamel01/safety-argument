// T103 (S3, FR-033, FR-011, SC-016): J-4, GSN to CAE in 2 steps. Needs a build and web/data/snapshot.json from tests/fixtures/toy-results.json.
// Element types and block types are read from the snapshot, never inferred from id prefixes.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { copy } from "../../copy";
import { fill } from "../../lib/fill";
import { journey } from "../prototype/helpers";

type El = { id: string; type: string; text: string; "x-cae-block"?: string };
const ELEMENTS: El[] = JSON.parse(readFileSync(join(process.cwd(), "data/snapshot.json"), "utf8")).elements;
const CLAIMS = ELEMENTS.filter((e) => e.type === "claim").map((e) => e.id).sort();
const STRATEGIES = ELEMENTS.filter((e) => e.type === "strategy");
const SELECTED = CLAIMS[CLAIMS.length - 1];

test("J-4: switch to CAE in 2 steps; same claim ids, each strategy's block type, selection kept and in view", async ({ page }) => {
  const j = await journey(page, 2);
  const ids = () => page.locator(".tree a[data-claim-id]").evaluateAll((as) => as.map((a) => a.getAttribute("data-claim-id")!).sort());
  await j.goto(`/argument/?claim=${SELECTED}`); // J-4.1
  await expect(page.locator(`.tree a[data-claim-id="${SELECTED}"][aria-current="true"]`)).toBeAttached(); // hydrated
  const gsn = await ids();
  expect(gsn).toEqual(CLAIMS);
  await page.getByRole("link", { name: copy["argument.switch.cae"].text, exact: true }).click(); // J-4.2
  await expect(page).toHaveURL(new RegExp(`/argument/cae/\\?claim=${SELECTED}$`));
  expect(await ids()).toEqual(gsn);
  for (const s of STRATEGIES) await expect(page.locator(".tree .node").filter({ hasText: s.text }).first().locator(".tag")).toHaveText(fill(copy["argument.cae.blocktype"].text, { block_type: s["x-cae-block"]! }));
  const selected = page.locator(`.tree a[data-claim-id="${SELECTED}"]`);
  await expect(selected).toHaveAttribute("aria-current", "true");
  await expect(selected).toBeInViewport();
  j.done();
});
