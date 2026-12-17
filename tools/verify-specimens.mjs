/* Every live specimen is what Prismata's component model says (5A).
 *
 * A component page shows its component in every state of the record's state map, rendered
 * from the model that @prismata/core publishes (src/model/). This loads each component page
 * and, for each state, compares the parts the page draws (their data-part names, in order)
 * with the parts the model has in that state, and the state each part is held in with the
 * change the model names. Comparing the specimens' pixels with the baseline is the B-7
 * conformance report's job; this checks that the page follows the model.
 *
 *   node tools/verify-specimens.mjs   (needs the built site on 4321)
 */
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as engines from 'playwright';
import { HELD } from '../src/model/web-map.mjs';

const engine = engines[process.env.PRISMATA_BROWSER || 'chromium'];
const ORIGIN = process.env.PRISMATA_ORIGIN || 'http://localhost:4321';
const HERE = dirname(fileURLToPath(import.meta.url));
const DIST = resolve(HERE, '../dist');
const CORE = resolve(HERE, '../node_modules/@prismata/core/tokens/components');
const json = (f) => JSON.parse(readFileSync(f, 'utf8'));

const index = json(resolve(CORE, 'index.json'));
const models = index.categories.flatMap((c) => json(resolve(CORE, c.file)).components);

/* What the web draws for a component in a state: its parts in that state, the plane's
   hairlines drawn by the plane itself. */
function expected(c, st) {
  if (!c.parts.length) return ['(nothing drawn)'];
  const parts = c.parts.filter((p) => !p.when || p.when.includes(st));
  if (!parts.length) return ['(not shown)'];
  if (parts.length === 1 && parts[0].pattern) return [parts[0].name];
  const plane = parts.find((p) => p.name === 'Plane' && p.pattern);
  if (plane) return ['Plane', ...parts.filter((p) => p !== plane && p.kind !== 'divider').map((p) => p.name)];
  if (parts.every((p) => p.pattern)) return ['(column)', ...parts.map((p) => p.name)];
  // the general case: every part in the state, in order, what it holds after it
  const out = [];
  (function walk(ps) { for (const p of ps) { if (p.when && !p.when.includes(st)) continue; const n = typeof p.repeats === 'number' ? p.repeats : 1; for (let k = 0; k < n; k++) { out.push(p.name); if (!p.pattern && !p.standIn) walk(p.parts || []); } } })(c.parts);
  return out;
}

const failures = [];
let checked = 0;
const browser = await engine.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  for (const c of models) {
    if (!existsSync(resolve(DIST, `components/${c.id}.html`))) { failures.push(`${c.id}: no page components/${c.id}.html`); continue; }
    await page.goto(`${ORIGIN}/components/${c.id}.html`, { waitUntil: 'load' });
    const drawn = await page.$$eval('[data-model-state]', (figs) => figs.map((f) => ({
      state: f.getAttribute('data-model-state'),
      parts: [...f.querySelectorAll('[data-part]')].map((e) => ({ part: e.getAttribute('data-part'), held: e.getAttribute('data-prismata-state') })),
    })));
    const states = Object.keys(c.states);
    for (const st of states) {
      const fig = drawn.find((d) => d.state === st);
      if (!fig) { failures.push(`${c.id}: no specimen for ${st}`); continue; }
      checked++;
      const want = expected(c, st), got = fig.parts.map((p) => p.part);
      if (want.join('|') !== got.join('|')) failures.push(`${c.id} ${st}: the page draws [${got.join(', ')}], the model says [${want.join(', ')}]`);
      for (const [name, ch] of Object.entries(c.states[st].parts || {})) {
        if (!ch.family) continue;
        const p = fig.parts.find((x) => x.part === name);
        if (p && p.held !== HELD[ch.family]) failures.push(`${c.id} ${st}: ${name} is held as ${p.held}, the model says ${ch.family}`);
      }
    }
    for (const d of drawn) if (!states.includes(d.state)) failures.push(`${c.id}: a specimen for ${d.state}, which is not one of its states`);
  }
} finally {
  await browser.close();
}
if (failures.length) { console.error(failures.join('\n')); console.error(`specimens: ${failures.length} problems`); process.exitCode = 1; }
else console.log(`specimens: ${checked} states of ${models.length} components follow the model`);
