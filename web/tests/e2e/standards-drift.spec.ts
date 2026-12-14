// T116 (S3, SC-015, FR-048, FR-049): the Standards view equals the x-std data in the case (no drift), every row has a level word,
// unchecked rows are labelled, a SECONDARY row shows its source, and the built site never uses the conformance wording of FR-049.
// Expected values are worked out here from the elements' and defeaters' own x-std in the snapshot, not from its standards section.
// Run against the plain build (`npm run build`): the page then has no ?state= switch.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { copy } from "../../copy";
import { fill } from "../../lib/fill";
import type { Snapshot } from "../../lib/snapshot.types";

const SNAP: Snapshot = JSON.parse(readFileSync(join(process.cwd(), "data/snapshot.json"), "utf8"));
const CAT = SNAP.standards.catalogue!;
const text = (key: keyof typeof copy) => copy[key].text;
// the two phrases SC-015 names, spelled in pieces so this file passes the banned-words scan itself
const BANNED = ["conform" + "s to", "compliant" + " with"];
const LEVEL = { P: "standards.level.p", OP: "standards.level.op", TOC: "standards.level.toc" } as const;

// per catalogue key and relation, the ids that cite it: the case's own x-std
const cited: Record<string, { addresses: string[]; partial: string[]; gap: string[] }> = {};
for (const e of [...SNAP.elements, ...SNAP.ledger]) {
  for (const r of e["x-std"] ?? []) (cited[`${r.standard}:${r.clause}`] ??= { addresses: [], partial: [], gap: [] })[r.relation].push(e.id);
}

test("standards drift: the rows rendered equal the case's x-std data, clause by clause", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/standards/");
  const keys = Object.keys(CAT);
  await expect(page.locator("main [data-standard] tbody tr")).toHaveCount(keys.length); // one row per catalogue clause, no more and no fewer
  for (const key of keys) {
    const row = page.locator(`main tr[data-key="${key}"]`);
    await expect(row, key).toHaveCount(1);
    for (const col of ["addresses", "partial", "gap"] as const) {
      const shown = await row.locator(`[data-col=${col}] [data-element]`).evaluateAll((els) => els.map((e) => e.getAttribute("data-element")!).sort());
      expect(shown, `${key} ${col}`).toEqual([...(cited[key]?.[col] ?? [])].sort());
    }
  }
  for (const k of Object.keys(cited)) expect(CAT[k], `${k} is in the catalogue`).toBeDefined();
});

test("standards drift: every row shows a level word; TOC and SECONDARY rows are labelled; a SECONDARY row shows its source", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/standards/");
  let unchecked = 0;
  for (const [std, m] of Object.entries(SNAP.standards.matrices!)) {
    for (const r of m.rows) {
      const level = page.locator(`main tr[data-key="${std}:${r.clause}"] [data-col=level]`);
      const word = r.level === "SECONDARY" ? fill(text("standards.level.secondary"), { source: r.source!.cite }) : text(LEVEL[r.level]);
      await expect(level).toContainText(word);
      if (r.level === "TOC" || r.level === "SECONDARY") unchecked++;
    }
  }
  expect(unchecked, "the toy case has unchecked rows").toBeGreaterThan(0);
  await expect(page.getByText(text("standards.notice.unchecked"), { exact: true })).toBeVisible();
});

test("standards drift: no conformance wording (FR-049) anywhere in web/out", () => {
  const hits: string[] = [];
  const walk = (dir: string) => {
    for (const f of readdirSync(dir)) {
      const p = join(dir, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(html|js|json|txt|css)$/.test(f)) {
        const t = readFileSync(p, "utf8").toLowerCase();
        for (const w of BANNED) if (t.includes(w)) hits.push(`${p}: ${w}`);
      }
    }
  };
  walk(join(process.cwd(), "out"));
  expect(hits).toEqual([]);
});
