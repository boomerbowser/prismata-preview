/* Run the motion runtime's contracts in a real browser and record the result.
 *
 * The contracts live on the site, at motion-contracts.html, where a reader can
 * run them in their own browser. This presses the same button and writes what
 * came back to website/verification/motion-runtime-checks.json, which the
 * front page and the verification report quote. The record used to be written
 * by hand, and went on saying 54 recipes after the library had 60.
 *
 *   node tools/verify-motion-runtime.mjs   (needs the built site on 4321)
 */
import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ORIGIN = process.env.PRISMATA_ORIGIN || 'http://localhost:4321';
const RECORD = resolve(dirname(fileURLToPath(import.meta.url)), '../website/verification/motion-runtime-checks.json');

const browser = await chromium.launch();
let summary;
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(`${ORIGIN}/motion-contracts.html`, { waitUntil: 'load' });
  await page.waitForFunction(() => Boolean(document.body.__vue_app__));
  await page.locator('#run').click();
  await page.waitForFunction(() => Boolean(window.PRISMATA_CONTRACTS), null, { timeout: 180000 });
  summary = await page.evaluate(() => window.PRISMATA_CONTRACTS);
} finally {
  await browser.close();
}

const record = {
  scope: 'Motion runtime contracts, run in headless Chromium on the installed Motion and GSAP bundle; not accessibility or cross-browser certification',
  passed: summary.passed, failed: summary.failed, recipes: summary.recipes, results: summary.results,
};
writeFileSync(RECORD, `${JSON.stringify(record, null, 2)}\n`);
for (const result of summary.results.filter((item) => item.status === 'fail')) console.error(`${result.name}: ${result.error}`);
console.log(JSON.stringify({ suite: 'motion runtime contracts', passed: summary.passed, failed: summary.failed, recipes: summary.recipes }, null, 2));
if (summary.failed) process.exit(1);
