// The confidence page reads the snapshot only: no prototype fixture data (lib/fixtures) in its static HTML or in any script its HTML loads.
// Reads web/out, so it works on the plain build and on the proto build alike.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

const OUT = join(process.cwd(), "out");
const FIXTURE_MARKERS = ["fx-run-", "fixture (placeholder)"];

test("confidence.build: the page and the scripts it loads carry no prototype fixture data", () => {
  const html = readFileSync(join(OUT, "confidence/index.html"), "utf8");
  const chunks = [...new Set([...html.matchAll(/\/_next\/static\/[^"\\\s]+\.js/g)].map((m) => m[0]))];
  expect(chunks.length, "the page loads scripts").toBeGreaterThan(0);
  for (const [name, text] of [["confidence/index.html", html], ...chunks.map((c) => [c, readFileSync(join(OUT, c), "utf8")] as const)]) {
    for (const marker of FIXTURE_MARKERS) expect(text.includes(marker), `${name} contains ${marker}`).toBe(false);
  }
});
