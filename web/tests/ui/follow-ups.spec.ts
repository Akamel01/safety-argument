// Ticket 03 review follow-ups carried on issue #6: tokens for the size literals, copy through microcopy.csv, self-hosted mono.
import { expect, test } from "@playwright/test";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const WEB = join(__dirname, "..", "..");
const read = (p: string) => readFileSync(join(WEB, p), "utf8");
function walk(dir: string, out: string[] = []): string[] {
  for (const f of readdirSync(join(WEB, dir))) {
    const rel = join(dir, f);
    if (statSync(join(WEB, rel)).isDirectory()) walk(rel, out);
    else if (/\.(css|tsx)$/.test(f)) out.push(rel);
  }
  return out;
}

test("follow-up: no px, rem or em size literal outside tokens (media queries excepted)", () => {
  const files = ["app/globals.css", ...walk("components"), ...walk("app").filter((p) => p.endsWith(".tsx"))];
  const bad: string[] = [];
  for (const f of files) {
    read(f).split("\n").forEach((line, i) => {
      if (/@media/.test(line)) return;
      if (/(?<![\w#-])-?\d*\.?\d+(px|rem|em)\b/.test(line)) bad.push(`${f}:${i + 1}: ${line.trim().slice(0, 80)}`);
    });
  }
  expect(bad).toEqual([]);
});
test("follow-up: Crown takes its size from a token, not a numeric default", () => {
  expect(read("components/shell/Crown.tsx")).not.toMatch(/size\s*=\s*\d/);
});
test("follow-up: Footer and lib/copy.ts hold no hard-coded sentence", () => {
  const footer = read("components/shell/Footer.tsx");
  expect(footer).not.toMatch(/>\s*[A-Z][a-z]+[^<{]*</);
  expect(footer).not.toMatch(/"[A-Z][a-z]+ [^"]+"/);
  const lib = read("lib/copy.ts");
  expect(lib.split("\n").filter((l) => /["'`][A-Z][a-z]+(\s[\w{}$.,'-]+){2,}/.test(l) && !l.trim().startsWith("//"))).toEqual([]);
});
test("follow-up: the prototype footer sentence is a microcopy.csv row", () => {
  expect(readFileSync(join(WEB, "..", "docs/ui/02-ia/microcopy.csv"), "utf8")).toContain("hand-made fixture");
});
test("follow-up: Geist Mono is self-hosted and used for ids", async ({ page, request }) => {
  const r = await request.get("/fonts/geist-mono-latin-wght-normal.woff2");
  expect(r.status()).toBe(200);
  expect(read("styles/tokens.css")).toContain("/fonts/geist-mono-latin-wght-normal.woff2");
  await page.goto("/gallery/");
  const loaded = await page.evaluate(async () => {
    await document.fonts.load('400 1em "Geist Mono"');
    return document.fonts.check('1em "Geist Mono"');
  });
  expect(loaded).toBe(true);
});
