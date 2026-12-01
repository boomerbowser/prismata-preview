/* Every page is taken over by the browser exactly as the server rendered it.
 *
 * A page is rendered twice: to HTML by the build, and again in the browser,
 * where Vue walks the HTML it was sent and attaches to it. When the two
 * disagree Vue repairs the document and carries on, and nothing fails: the
 * reader sees a flash, or a control whose state is the server's and not theirs.
 * It says so once, in the console, which nobody reads.
 *
 * This reads it. Every page is loaded once in the library's defaults and once
 * with a saved preference record that differs from every default, and fails
 * on a hydration mismatch, an uncaught error or a console error.
 *
 *   node tools/verify-hydration.mjs   (needs the built site on 4321)
 *
 * Build with PRISMATA_HYDRATION_DETAILS=1 to have each mismatch named.
 */
import { readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as engines from 'playwright';

/* Chromium unless told otherwise: PRISMATA_BROWSER=webkit or firefox. */
const engine = engines[process.env.PRISMATA_BROWSER || 'chromium'];

const ORIGIN = process.env.PRISMATA_ORIGIN || 'http://localhost:4321';
const DIST = resolve(dirname(fileURLToPath(import.meta.url)), '../dist');
const pages = [
  ...readdirSync(DIST).filter((file) => file.endsWith('.html') && file !== 'motion-contracts.html'),
  ...['docs', 'verification'].flatMap((dir) => readdirSync(resolve(DIST, dir))
    .filter((file) => file.endsWith('.html')).map((file) => `${dir}/${file}`)),
].sort();

/* Nothing here is a default, so a page that renders the saved record before
   it has hydrated disagrees with the server on every control. */
const SAVED = {
  palette: 'cobalt', mode: 'dark', atmosphere: 40, translucency: 60, elevation: 80, radius: 16,
  density: 'compact', reduced: true, font: 'system', reduceMotion: true, motionSpeed: 0.5,
};

const failures = [];
const browser = await engine.launch();
try {
  for (const saved of [null, SAVED]) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    if (saved) {
      await context.addInitScript((record) => {
        localStorage.setItem('prismata-design-system-v1', JSON.stringify(record));
      }, saved);
    }
    for (const path of pages) {
      const page = await context.newPage();
      const said = [];
      page.on('console', (message) => {
        /* A failed request is reported once, below, with its address. */
        if (/Failed to load resource/.test(message.text())) return;
        if (message.type() === 'error' || /hydration/i.test(message.text())) said.push(message.text());
      });
      page.on('pageerror', (error) => said.push(`uncaught: ${error.message}`));
      page.on('response', (response) => { if (response.status() >= 400) said.push(`${response.status()} for ${response.url()}`); });
      await page.goto(`${ORIGIN}/${path}`, { waitUntil: 'load' });
      await page.waitForFunction(() => Boolean(document.body.__vue_app__), null, { timeout: 2000 })
        .catch(() => said.push('the page was never taken over: no Vue app mounted on <body>'));
      await page.waitForTimeout(150);
      const where = `${path}${saved ? ' (with saved preferences)' : ''}`;
      for (const text of said) failures.push(`${where}: ${text}`);
      await page.close();
    }
    await context.close();
  }
} finally {
  await browser.close();
}

if (failures.length) {
  for (const failure of failures) console.error(failure);
  process.exit(1);
}
console.log(JSON.stringify({ suite: 'every page hydrates as rendered', pages: pages.length, failures: [] }, null, 2));
