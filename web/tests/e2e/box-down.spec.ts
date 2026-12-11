// S3 box-down (T089, US2, SC-004): with the API unreachable the site still serves, and the served snapshot.json
// has the sha256 of the published one (web/data/snapshot.json, which the build copies to /snapshot.json).
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

test("site serves with the API unreachable and snapshot.json matches the published hash", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const blocked: string[] = [];
  // the box is down: every API path and every other origin refuses to connect
  await page.route("**/*", (route) => {
    const u = new URL(route.request().url());
    if (u.origin !== origin || /^\/api(\/|$)/.test(u.pathname)) {
      blocked.push(u.href);
      return route.abort("connectionrefused");
    }
    return route.continue();
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /Safety argument/ })).toBeVisible();
  await page.goto("/argument/");
  await expect(page.getByRole("heading", { level: 1, name: "Argument" })).toBeVisible();
  expect(blocked, "the site never reaches for the API").toEqual([]);

  const res = await page.request.get("/snapshot.json");
  expect(res.ok()).toBe(true);
  const served = createHash("sha256").update(await res.body()).digest("hex");
  const published = createHash("sha256").update(readFileSync(join(process.cwd(), "data/snapshot.json"))).digest("hex");
  expect(served).toBe(published);
  // TODO(T127): compare with the deployed /snapshot.sha256. Until then, prove the pages render from the served snapshot:
  // the run id the home page prints is the one in the served snapshot.
  const runId = (JSON.parse(await res.text()) as { meta: { run_id: string } }).meta.run_id;
  await page.goto("/");
  await expect(page.getByText(`Published run ${runId}`)).toBeVisible();
});
