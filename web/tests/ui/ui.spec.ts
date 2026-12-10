// U8 b, c, e, i for every matrix cell x viewport x theme (from the idea-to-production UI gate template).
// Needs the `?state=<state>` switch, so run it against `npm run build:proto`. Run from web/.
// Off by default (UI_GATE=1 turns it on; ticket 04 wires it into scripts/gate.sh). The screenshot step (c) also needs
// UI_VISUAL=1, because baselines are generated only in the box's pinned image.
import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync, existsSync } from 'node:fs';

const SCALE = process.env.UI_SCALE ?? 'M'; // UI scale from docs/ui/00-brief.md, not the risk tier
const VIEWPORTS = [
  { name: '375', width: 375, height: 812 },
  ...(SCALE === 'L' ? [{ name: '768', width: 768, height: 1024 }] : []),
  { name: '1280', width: 1280, height: 800 },
];
const THEMES = ['light', 'dark'] as const;
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];
const KNOWN: string[] = existsSync('tests/ui/axe-known.json')
  ? JSON.parse(readFileSync('tests/ui/axe-known.json', 'utf8')) // "<cell>|<rule id>", each with a ticket
  : [];

function csv(path: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [], cell = '', quoted = false;
  for (const ch of readFileSync(path, 'utf8')) {
    if (quoted) { if (ch === '"') quoted = false; else cell += ch; }
    else if (ch === '"') quoted = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (ch !== '\r') cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows;
  return body.filter(r => r.some(Boolean)).map(r => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? '').trim()])));
}

// route per screen, with the fixture ids the prototype uses for [claim_id] and [run_id]; trailing slash for the static export
const routes: Record<string, string> = Object.fromEntries(
  csv('../docs/ui/02-ia/routes.csv').map(r => [r.screen, r.route.replace('[claim_id]', 'G-phx-any').replace('[run_id]', 'fx-run-0003').replace(/\/?$/, '/')]),
);
const cells = csv('../docs/ui/05-screens/matrix.csv').filter(r => !/^N\/A/i.test(r.spec));

async function watch(page: Page) {
  const problems: string[] = [];
  page.on('console', m => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
  page.on('requestfailed', r => problems.push(`request failed: ${r.url()}`));
  page.on('response', r => { if (r.status() >= 400) problems.push(`HTTP ${r.status()}: ${r.url()}`); });
  return problems;
}

test.skip(!process.env.UI_GATE, 'set UI_GATE=1 to run the UI gate matrix');

for (const { screen, state } of cells) {
  const cell = `${screen}.${state}`;
  for (const vp of VIEWPORTS) {
    for (const theme of THEMES) {
      test(`ui ${cell} @${vp.name} ${theme}`, async ({ page }) => {
        expect(routes[screen], `routes.csv has no route for screen ${screen}`).toBeTruthy();
        const problems = await watch(page);
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
        const sep = routes[screen].includes('?') ? '&' : '?';
        await page.goto(`${routes[screen]}${sep}state=${encodeURIComponent(state)}`);
        await page.waitForLoadState('networkidle');

        // b: accessibility
        const axe = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
        const serious = axe.violations
          .filter(v => v.impact === 'serious' || v.impact === 'critical')
          .filter(v => !KNOWN.includes(`${cell}|${v.id}`))
          .map(v => `${v.id}: ${v.nodes.length} node(s)`);
        expect(serious, 'serious or critical axe violations').toEqual([]);

        // e: responsive sanity
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, 'horizontal scroll').toBeLessThanOrEqual(0);

        // c: visual regression (mask anything marked dynamic)
        if (process.env.UI_VISUAL) await expect(page).toHaveScreenshot(`${cell}-${vp.name}-${theme}.png`, {
          fullPage: true,
          animations: 'disabled',
          mask: [page.locator('[data-dynamic]')],
        });

        // i: console and network
        expect(problems, 'console errors or failed requests').toEqual([]);
      });
    }
  }
}
