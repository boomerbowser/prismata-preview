/* Checks a category's component pages at a phone width for anything in a state's specimen
 * that runs past the screen's right edge.
 *
 *   node tools/check-overflow.mjs <category> [width]   (needs the built site on 4321)
 *
 * The category is a file in @prismata/core's tokens/components (inputs, actions, overlays …).
 * Width defaults to 375. Exits 1 and lists the parts when something overflows. */
import { chromium } from 'playwright';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const [category = 'inputs', width = '375'] = process.argv.slice(2);
const ORIGIN = process.env.PRISMATA_ORIGIN || 'http://localhost:4321';
const file = fileURLToPath(new URL(`../node_modules/@prismata/core/tokens/components/${category}.json`, import.meta.url));
const { components } = JSON.parse(fs.readFileSync(file, 'utf8'));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: Number(width), height: 800 } });
const bad = [];
for (const c of components) {
  await page.goto(`${ORIGIN}/components/${c.id}.html`);
  const over = await page.evaluate(() => {
    const w = document.documentElement.clientWidth;
    return [...document.querySelectorAll('.a-state *')]
      .filter((e) => e.getBoundingClientRect().right > w + 1)
      // a scene clips what it holds, as the board draws it (a drawer dragged past its edge)
      .filter((e) => { const s = e.parentElement.closest('.a-model-layer:has(> .a-model-scene)'); return !(s && s.getBoundingClientRect().right <= w + 1); })
      .map((e) => e.getAttribute('data-part') || e.className)
      .slice(0, 3);
  });
  if (over.length) bad.push(`${c.id}: ${over.join(', ')}`);
}
await browser.close();
console.log(bad.length ? bad.join('\n') : `no overflow at ${width}px on ${components.length} ${category} pages`);
process.exitCode = bad.length ? 1 : 0;
