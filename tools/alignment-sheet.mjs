/* The alignment pass (Meridian, 17 December 2026): every component family drawn for core is
 * checked against the baseline, so no specimen is drawn wrong or misses a feature.
 *
 * For each component of a category and each of its states this crops the baseline's own cell
 * (Prism, light; dark with PRISMATA_MODE=dark) from the baseline's latest export of its board, and captures the page's live
 * specimen at the same scale, then writes one sheet per component with the two side by side.
 * Reading the sheets is the pass; tools/verify-specimens.mjs checks the parts, this shows the
 * look. Sketch is never opened (Meridian, 17 December 2026: rebuild only to test a builder or
 * record change; view and compare from the exports). The cell's place on its board comes from
 * the document; the export must be of the same drawing (check with the baseline's
 * tools/compare-builds.mjs when in doubt).
 *
 *   node tools/alignment-sheet.mjs <category> [component …]   (needs the built site on 4321)
 *
 * Writes validation/alignment/<category>/<component>.png (not committed).
 */
import { execFileSync } from 'node:child_process'; // unzip, to read the document's pages
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, existsSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const HERE = dirname(fileURLToPath(import.meta.url));
const ORIGIN = process.env.PRISMATA_ORIGIN || 'http://localhost:4321';
const BASELINE = process.env.PRISMATA_BASELINE || resolve(HERE, '../../../core-next/baseline/Prismata Baseline');
const EXPORT = process.env.PRISMATA_EXPORT || resolve(HERE, '../../../core/baseline/exports/v49');
const MODE = process.env.PRISMATA_MODE === 'dark' ? 'dark' : 'light'; // the sheets compare light unless asked
const MARGIN = 20; // layout: room around a cell for its shadows and focus halo
/* Where each category is drawn (baseline/tools/check-model.mjs, DRAWN). */
const DRAWN = {
  actions: { document: '04 Actions and inputs', page: 'Actions', board: /^Actions \/ Prism \/ Light$/, cell: 'Action' },
  inputs: { document: '04 Actions and inputs', page: 'Inputs', board: /^Inputs \/ .+ \/ Prism \/ Light$/, cell: 'Input' },
  feedback: { document: '05 Navigation, overlays and feedback', page: 'Feedback', board: /^Feedback \/ Prism \/ Light$/, cell: 'Comp' },
  navigation: { document: '05 Navigation, overlays and feedback', page: 'Navigation', board: /^Navigation \/ Prism \/ Light$/, cell: 'Comp' },
  overlays: { document: '05 Navigation, overlays and feedback', page: 'Overlay components', board: /^Overlay components \/ Prism \/ Light$/, cell: 'Comp' },
  'data-display': { document: '06 Data display and typography', page: 'Data display', board: /^Data display \/ Prism \/ Light$/, cell: 'Comp' },
  typography: { document: '06 Data display and typography', page: 'Typography', board: /^Typography \/ Prism \/ Light$/, cell: 'Comp' },
  charts: { document: '08 Charts', page: 'Charts', board: /^Charts \/ Prism \/ Light$/, cell: 'Comp' },
  commerce: { document: '09 Media and commerce', page: 'Commerce', board: /^Commerce \/ Prism \/ Light$/, cell: 'Comp' },
  screens: { document: '10 Blocks and screens', page: 'Screens', board: /^Screens \/ Prism \/ Light$/, cell: 'Comp' },
  blocks: { document: '10 Blocks and screens', page: 'Blocks', board: /^Blocks \/ Prism \/ Light$/, cell: 'Comp' },
  media: { document: '09 Media and commerce', page: 'Media', board: /^Media \/ Prism \/ Light$/, cell: 'Comp' },
  utility: { document: '07 Layout and utility', page: 'Utility', board: /^Utility \/ Prism \/ Light$/, cell: 'Comp' },
  layout: { document: '07 Layout and utility', page: 'Layout', board: /^Layout \/ Prism \/ Light$/, cell: 'Comp' },
};

const [category, ...only] = process.argv.slice(2);
const D = DRAWN[category];
if (!D) { console.error(`usage: node tools/alignment-sheet.mjs <${Object.keys(DRAWN).join('|')}> [component …]`); process.exit(2); }
const model = JSON.parse(readFileSync(resolve(HERE, `../node_modules/@prismata/core/tokens/components/${category}.json`), 'utf8'));
const ids = model.components.map((c) => c.id).filter((id) => !only.length || only.includes(id));

// the cells, by name, from the document's page
const tmp = mkdtempSync(join(tmpdir(), 'pr-align-'));
// the unzipped pages are this run's alone (a document's pages run to hundreds of MB): gone when it ends
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => process.exit(130));
execFileSync('unzip', ['-q', '-o', join(BASELINE, `${D.document}.sketch`), 'pages/*', '-d', tmp]);
const cells = new Map();
for (const f of readdirSync(join(tmp, 'pages'))) {
  const p = JSON.parse(readFileSync(join(tmp, 'pages', f), 'utf8'));
  if (p.name !== D.page) continue;
  for (const b of p.layers) if (D.board.test(MODE === 'dark' ? b.name.replace(/Dark$/, 'Light') : b.name) && b.name.endsWith(MODE === 'dark' ? 'Dark' : 'Light')) for (const g of b.layers) if (g.name.startsWith(D.cell + ' / ')) cells.set(g.name, { board: b.name, frame: drawnBounds(g), size: b.frame });
}
// A cell's place on its board is what it draws: some cells' group frames are not fitted to their
// layers, so the bounds are the union of every leaf, through nested groups' offsets.
function drawnBounds(g) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  (function walk(n, ox, oy) {
    for (const l of n.layers || []) {
      const x = ox + l.frame.x, y = oy + l.frame.y;
      if (l.layers && l.layers.length) walk(l, x, y);
      else { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + l.frame.width); y1 = Math.max(y1, y + l.frame.height); }
    }
  })(g, g.frame.x, g.frame.y);
  return x0 === Infinity ? g.frame : { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
}
// the board's exported picture (its name's " / " are folders), as a data URL, once each
const boards = new Map();
const boardUrl = (name) => {
  if (!boards.has(name)) { const f = join(EXPORT, D.document, `${name}.png`); boards.set(name, existsSync(f) ? 'data:image/png;base64,' + readFileSync(f).toString('base64') : null); }
  return boards.get(name);
};
const out = resolve(HERE, `../validation/alignment/${category}${MODE === 'dark' ? '-dark' : ''}`);
const shots = join(tmp, 'shots');
mkdirSync(out, { recursive: true });
mkdirSync(shots, { recursive: true });

const want = [];
for (const c of model.components) if (ids.includes(c.id)) for (const st of Object.keys(c.states)) { const cell = cells.get(`${D.cell} / ${c.id} / ${st}`); if (cell) want.push([c.id, st, cell]); }

const browser = await chromium.launch({ args: ['--use-angle=metal'] });
// held still, as the board draws a movement: an indeterminate bar or ring on its still frame (R-12, R-13)
const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
// the baseline's cells are Prism, light: the page is shown in the same palette and mode
await page.addInitScript((mode) => localStorage.setItem('prismata-design-system-v1', JSON.stringify({ palette: 'prism', mode })), MODE);
for (const id of ids) {
  // the skeleton's still form has no band (R-44), and the board draws the band: let it sweep
  const bones = (ps) => (ps || []).some((q) => (q.drawnAs || q.name) === 'Bone' || bones(q.parts));
  await page.emulateMedia({ reducedMotion: id === 'skeleton' || bones((model.components.find((c) => c.id === id) || {}).parts) ? 'no-preference' : 'reduce' });
  await page.goto(`${ORIGIN}/components/${id}.html`, { waitUntil: 'load' });
  await page.waitForTimeout(400);
  const rows = [];
  for (const [, st, cell] of want.filter((w) => w[0] === id)) {
    const fig = page.locator(`[data-model-state="${st}"] > :first-child`);
    const web = join(shots, `${id}--${st}.png`);
    if (!(await fig.count())) continue;
    const url = boardUrl(cell.board), f = cell.frame, x = f.x - MARGIN, y = f.y - MARGIN, w = f.width + 2 * MARGIN, h = f.height + 2 * MARGIN;
    // Like for like: the page's atmosphere is laid out as if the page were this cell's board,
    // so the specimen sits on the same part of the same gradients the board cell sits on (the
    // builder paints Plastic with the CSS rule, sized to the board). Translucent materials show
    // what is behind them, so without this the page reads paler wherever its column falls.
    await fig.scrollIntoViewIfNeeded();
    const box = await fig.boundingBox();
    await page.evaluate(({ f, size, box }) => {
      const pg = document.querySelector('.a-page'), r = pg.getBoundingClientRect();
      const n = getComputedStyle(pg).backgroundImage.split(/,\s*(?=(?:radial|linear|conic)-gradient)/).length;
      const at = `${box.x - r.left - f.x}px ${box.y - r.top - f.y}px`;
      // the board draws each cell straight on Plastic; the page holds its specimens in a Frost
      // panel, whose 45% white fill would pale the capture, so the panel steps aside for it
      if (!document.getElementById('a-sheet-plain')) document.head.insertAdjacentHTML('beforeend', '<style id="a-sheet-plain">.a-states.pr-frost::before,.a-states.pr-frost::after{display:none!important}.a-states.pr-frost{background:none!important;box-shadow:none!important;border-color:transparent!important}</style>');
      Object.assign(pg.style, { backgroundSize: Array(n).fill(`${size.width}px ${size.height}px`).join(', '), backgroundPosition: Array(n).fill(at).join(', '), backgroundRepeat: 'no-repeat', backgroundAttachment: 'scroll' });
    }, { f, size: cell.size, box });
    // the same margin round the specimen as round the cell, so a shadow or a focus ring is not cut
    await page.screenshot({ path: web, clip: { x: box.x - MARGIN, y: box.y - MARGIN, width: box.width + 2 * MARGIN, height: box.height + 2 * MARGIN } });
    // the export is 1x: shown at 2x, beside the page's 2x capture shown at 2x/2, both at the cell's own scale doubled
    const base = url ? `<div style="width:${w * 2}px;height:${h * 2}px;background:url(${url}) ${-x * 2}px ${-y * 2}px/${cell.size.width * 2}px ${cell.size.height * 2}px no-repeat"></div>` : 'no export';
    rows.push({ st, base, web: readFileSync(web).toString('base64') });
  }
  // one sheet: baseline on the left, the page on the right, both at 2x (shown at 1x)
  const html = `<!doctype html><meta charset=utf-8><style>body{margin:0;padding:24px;font:14px system-ui;background:#eee;color:#222}h1{font-size:18px}table{border-collapse:collapse}td,th{padding:12px;border-bottom:1px solid #ccc;vertical-align:top;text-align:left}img{background:#f4f4f6}</style><h1>${id}: the baseline (left) and the page (right)</h1><table><tr><th>State</th><th>Baseline</th><th>Page</th></tr>${rows.map((r) => `<tr><td>${r.st}</td><td>${r.base}</td><td><img src="data:image/png;base64,${r.web}"></td></tr>`).join('')}</table>`;
  const file = join(tmp, `${id}.html`);
  writeFileSync(file, html);
  const sheet = await browser.newPage({ viewport: { width: 1400, height: 800 }, deviceScaleFactor: 1 });
  await sheet.goto('file://' + file);
  await sheet.screenshot({ path: join(out, `${id}.png`), fullPage: true });
  await sheet.close();
}
await browser.close();
console.log(`alignment sheets for ${ids.length} ${category} components: ${out}`);
