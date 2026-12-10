// T033 (S3): the Crown living-mark library (papyrus-home#42) is not available, so LivingMarkStatus is the static Crown
// plus a text label (ADR 0020 fallback). Nothing in the web app may animate: no @keyframes, no custom spinner.
import { expect, test } from "@playwright/test";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const WEB = join(__dirname, "..", "..");
const EIGHT = ["idle", "loading", "thinking", "reading", "searching", "waiting", "developing", "done"];

function files(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) files(p, out);
    else if (/\.(css|tsx?|mjs|svg)$/.test(f)) out.push(p);
  }
  return out;
}
// public/brand is the brand library (allowed); everything else in the web app is ours
const ours = () =>
  ["app", "components", "lib", "styles", "copy", "scripts", "public"]
    .map((d) => join(WEB, d))
    .filter(existsSync)
    .flatMap((d) => files(d))
    .filter((p) => !relative(WEB, p).startsWith(join("public", "brand")));

test("no-new-animation: no @keyframes outside public/brand", () => {
  const hits = ours().filter((p) => /@keyframes/.test(readFileSync(p, "utf8"))).map((p) => relative(WEB, p));
  expect(hits).toEqual([]);
});
test("no-new-animation: no animation property except `none`, no spinner", () => {
  const bad: string[] = [];
  for (const p of ours()) {
    readFileSync(p, "utf8").split("\n").forEach((line, i) => {
      const anim = [...line.matchAll(/\banimation(?:-name)?\s*:\s*([^;}!]+)/g)].some((m) => m[1].trim() !== "none");
      if (anim || /\btransition\s*:\s*all\b/.test(line) || /\banimate-spin\b|\b[Ss]pinner\b|\bLoader\w*\b|animateTransform|<animate\b/.test(line)) bad.push(`${relative(WEB, p)}:${i + 1}`);
    });
  }
  expect(bad).toEqual([]);
});
test("no-new-animation: LivingMarkStatus variants are exactly the eight living-mark states", () => {
  const src = readFileSync(join(WEB, "components/ui/marks.ts"), "utf8");
  expect([...src.matchAll(/"([a-z]+)"/g)].map((m) => m[1])).toEqual(EIGHT);
});
test("no-new-animation: the gallery renders the eight states and no other mark", async ({ page }) => {
  await page.goto("/gallery/");
  const marks = await page.locator('[data-g^="LivingMarkStatus."]').evaluateAll((els) => els.map((e) => e.getAttribute("data-g")!.split(".")[1]));
  expect(marks).toEqual(EIGHT);
  const all = await page.locator("[data-mark]").evaluateAll((els) => els.map((e) => e.getAttribute("data-mark")!));
  for (const m of all) expect(EIGHT).toContain(m);
});
