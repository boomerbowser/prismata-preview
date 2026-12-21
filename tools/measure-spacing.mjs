/* Measure the room each text keeps inside its surface, on the built site.
 *
 *   npm run serve   (in another shell)
 *   node tools/measure-spacing.mjs [--widths 1440,390] [--pages index.html,...]
 *
 * The browser version of design/tools/measure-spacing.py, which measures the
 * Sketch boards. For every visible line of text it finds the nearest Prismata
 * surface that contains it (Frost, Resin, Haze, Stone, a button or a field
 * shell) and reads the distance from the text's box to each of that surface's
 * edges. Text in a running paragraph inside a reading column is measured to
 * its surface the same way.
 *
 * The floors are the record's (spacing floors, R-41): 8pt is the small
 * density's edge, the least any text may keep. A distance under it fails.
 * Text inside an inert specimen or a scrolled-away region is still measured:
 * a picture must keep room too.
 */
import { chromium } from 'playwright';

const ORIGIN = process.env.PRISMATA_ORIGIN || 'http://127.0.0.1:4321';
const arg = (name, fallback) => {
  const at = process.argv.indexOf(`--${name}`);
  return at > 0 ? process.argv[at + 1].split(',') : fallback;
};
const WIDTHS = arg('widths', ['1440', '390']).map(Number);
const PAGES = arg('pages', ['index.html', 'foundations.html', 'platforms.html', 'get-started.html', 'components/button.html', 'docs/materials.html']);
const FLOOR = 8;

const browser = await chromium.launch({ args: ['--use-angle=metal'] });
const findings = [];
const smallest = {};
for (const width of WIDTHS) {
  for (const scheme of ['light', 'dark']) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 2, colorScheme: scheme });
    for (const path of PAGES) {
      await page.goto(`${ORIGIN}/${path}`);
      await page.waitForFunction(() => document.body.__vue_app__);
      const result = await page.evaluate(() => {
        const SURFACE = '.pr-frost, .pr-resin, .pr-haze, .pr-stone, .pr-button, .pr-field-shell, .pr-resin-haze, .pr-frost-haze';
        const out = [];
        const walker = document.createTreeWalker(document.querySelector('.a-page'), NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          if (!node.textContent.trim()) continue;
          const host = node.parentElement;
          if (!host || host.closest('.visually-hidden, [hidden], .skip')) continue;
          const style = getComputedStyle(host);
          if (style.display === 'none' || style.visibility === 'hidden') continue;
          const surface = host.closest(SURFACE);
          if (!surface) continue;
          const range = document.createRange();
          range.selectNodeContents(node);
          const rects = [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
          if (!rects.length) continue;
          const text = {
            left: Math.min(...rects.map((r) => r.left)), right: Math.max(...rects.map((r) => r.right)),
            top: Math.min(...rects.map((r) => r.top)), bottom: Math.max(...rects.map((r) => r.bottom)),
          };
          let box = surface.getBoundingClientRect();
          if (!box.width || !box.height) continue;
          /* A surface that scrolls (the rail, taller than the window) holds
             more than its visible box: its text is measured to the edges of
             what it scrolls, where the text sits when scrolled to it. */
          const { overflowX, overflowY } = getComputedStyle(surface);
          if (/auto|scroll/.test(overflowY) && surface.scrollHeight > surface.clientHeight) {
            const top = box.top - surface.scrollTop;
            box = { left: box.left, right: box.right, top, bottom: top + surface.scrollHeight + (box.height - surface.clientHeight) };
          }
          if (/auto|scroll/.test(overflowX) && surface.scrollWidth > surface.clientWidth) {
            const left = box.left - surface.scrollLeft;
            box = { ...box, left, right: left + surface.scrollWidth + (box.right - box.left - surface.clientWidth) };
          }
          const sides = { left: text.left - box.left, right: box.right - text.right, top: text.top - box.top, bottom: box.bottom - text.bottom };
          const least = Math.min(...Object.values(sides));
          const kind = [...surface.classList].find((c) => c.startsWith('pr-')) || surface.tagName;
          out.push({ text: node.textContent.trim().slice(0, 40), kind, least: Math.round(least * 10) / 10, sides });
        }
        return out;
      });
      for (const item of result) {
        const key = `${item.kind}`;
        smallest[key] = Math.min(smallest[key] ?? Infinity, item.least);
        if (item.least < FLOOR) findings.push({ width, scheme, path, ...item });
      }
    }
    await page.close();
  }
}
await browser.close();
console.log(JSON.stringify({ suite: 'the room each text keeps', floor: FLOOR, widths: WIDTHS, pages: PAGES.length, smallestBySurface: smallest, findings }, null, 2));
if (findings.length) process.exitCode = 1;
