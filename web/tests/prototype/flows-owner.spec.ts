// T013 (S3, SC-016): J-5, J-6 and J-7 by clicks only against fixture owner pages (no auth, no API).
import { expect, test } from "@playwright/test";
import { budget } from "./helpers";

test("J-5 change a parameter, run, publish (6 steps)", async ({ page }) => {
  const b = budget(6);
  await page.goto("/owner/");
  b.step(); // J-5.1
  await expect(page.getByRole("heading", { level: 1, name: "Control panel" })).toBeVisible();
  await page.getByRole("radio", { name: "0.99" }).check();
  b.step(); // J-5.2 (a click on a preset; the prototype has no typing)
  await page.getByRole("button", { name: "Start run" }).click();
  b.step(); // J-5.3
  await expect(page.getByText(/Run fx-run-\d+ started\./)).toBeVisible();
  await expect(page.getByText("Threshold 0.99.")).toBeVisible();
  await page.getByRole("link", { name: "Open run" }).click();
  b.step(); // J-5.4
  await expect(page.getByRole("heading", { level: 1, name: /Run fx-run-/ })).toBeVisible();
  const table = page.getByRole("table", { name: "Status in this run and in the published run" });
  await expect(table.getByRole("row")).toHaveCount(10); // head + 9 claims
  await expect(table.getByText("Changed").first()).toBeVisible(); // differences marked by word
  b.step(); // J-5.5 read
  await page.getByRole("button", { name: "Publish run" }).click();
  b.step(); // J-5.6
  await expect(page.getByText(/Published\. Guests now see run fx-run-\d+\./)).toBeVisible();
  b.done();
});

test("J-6 what changed since the last release (2 steps)", async ({ page }) => {
  const b = budget(2);
  await page.goto("/owner/");
  b.step();
  await page.getByRole("link", { name: "Draft" }).click();
  b.step();
  await expect(page.getByRole("heading", { level: 1, name: "Draft against the latest release" })).toBeVisible();
  for (const h of ["Claims added, removed and changed", "Defeaters opened and closed", "Coverage change"]) {
    await expect(page.getByRole("heading", { name: h })).toBeVisible();
  }
  b.done();
});

test("J-7 guest tries an owner page (1 step)", async ({ page }) => {
  const b = budget(1);
  await page.goto("/owner/?state=signed-out");
  b.step();
  await expect(page.getByText("You are being sent to Papyrus sign-in. Nothing has changed.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Start run" })).toHaveCount(0); // no form, nothing to change
  b.done();
  await page.goto("/owner/callback/"); // J-7.A1: the callback sends the visitor on to the page they asked for
  await expect(page.getByRole("link", { name: "Continue to the owner page" })).toBeVisible();
});
