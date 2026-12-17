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

/* One element may draw several parts (web-map NATIVE: a native <input> draws the well, the
   caret and the value; a holder draws the faces it begins with). It names them in data-part,
   joined with " + ", the first being the part it stands at. Its other parts are taken out of
   the model's list (the first of each after the element's own place), and the element stands
   at its first part's place: the order the web lays them out in is the web's own. */
function compare(want, groups) {
  const exp = want.slice(), gone = new Set(), extra = [];
  let at = 0;
  for (const g of groups) {
    const i = exp.findIndex((n, j) => j >= at && !gone.has(j) && n === g[0]);
    if (i < 0) continue;
    at = i + 1;
    for (const n of g.slice(1)) { const j = exp.findIndex((x, q) => q > i && !gone.has(q) && x === n); if (j >= 0) gone.add(j); else extra.push(n); }
  }
  return { want: exp.filter((_, j) => !gone.has(j)), got: groups.map((g) => g[0]), extra };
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
      const groups = fig.parts.map((p) => p.part.split(' + '));
      const { want, got, extra } = compare(expected(c, st), groups);
      if (extra.length) failures.push(`${c.id} ${st}: the page says it draws [${extra.join(', ')}], which the model does not have here`);
      if (want.join('|') !== got.join('|')) failures.push(`${c.id} ${st}: the page draws [${fig.parts.map((p) => p.part).join(', ')}], the model says [${expected(c, st).join(', ')}]`);
      for (const [name, ch] of Object.entries(c.states[st].parts || {})) {
        if (!ch.family) continue;
        // a repeated part (five stars) is held where the drawing holds it: on one of its repeats
        const all = fig.parts.filter((x) => x.part.split(' + ')[0] === name), ok = (q) => q.held === HELD[ch.family] || (ch.tint === 'selected' && q.held === 'selected');
        const p = all.find(ok) || all[0];
        if (p && !ok(p)) failures.push(`${c.id} ${st}: ${name} is held as ${p.held}, the model says ${ch.family}`);
      }
    }
    for (const d of drawn) if (!states.includes(d.state)) failures.push(`${c.id}: a specimen for ${d.state}, which is not one of its states`);
  }
} finally {
  await browser.close();
}
if (failures.length) { console.error(failures.join('\n')); console.error(`specimens: ${failures.length} problems`); process.exitCode = 1; }
else console.log(`specimens: ${checked} states of ${models.length} components follow the model`);
