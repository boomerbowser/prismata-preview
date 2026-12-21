/* Web conformance against the Sketch baseline (Stage 7, B-7).
 *
 * Renders core 4.0's own classes in Chromium (Metal, 2x) in every palette and mode, and measures
 * them against the baseline's record and boards. Nothing here draws Prismata: the page carries
 * only core's stylesheet, theme and resolver, so what is measured is what a product gets.
 *
 *   node tools/conformance.mjs [--out <dir>]          (needs the built site on 4321)
 *
 * Sections (each writes <out>/<section>.json; the summary is <out>/summary.json):
 *   values   For every palette and mode, the button's state values core resolves
 *            (shadow lists, offsets, the sheen's opacity, the convex fill, the bulge, the pad
 *            squeeze) against the record's (baseline/handoff/reference/<palette>.css, with R-44's
 *            dark boost, which that file leaves out), and the box-shadow the browser computes for
 *            each state against the same list. Shadow lists are compared as the boards paint
 *            them: in Sketch's order, from the shell's outer edge, and with Sketch's inner blur
 *            (see asDrawn); gradients are sampled as Sketch mixes them (see compareGradient).
 *   depth    The all-palettes button board read as baseline/tools/read-depth-palettes.mjs reads
 *            it (L* top minus bottom on the ring and the pad, as each state's change from
 *            default), from Chromium's own pixels, against the ruled reading
 *            (exports/review/depth-reading-palettes.txt, R-51 1a).
 *   motion   The loading ring and the skeleton's glint sampled at the record's frame times
 *            (handoff/reference/loading-motion.json, skeleton.json).
 *   overlays Each overlay's values against the record, and the accessible form (R-60); then each
 *            overlay as pixels against its board in document 01 (P-51 A: within 2.0 levels).
 *   glass    The all-palettes button board as pixels (P-51 A, item 2): Chromium with the full
 *            fidelity tier (core's measured bend) against Sketch's own export of the board, in
 *            levels of 255, over each shell's outer 10pt and its inside (the label left out: that is
 *            type, not glass). The board is exported from a copy of the document; the baseline is
 *            never opened or rebuilt (R-64).
 *
 * PRISMATA_BASELINE points at core-next's baseline folder (default ../../core-next/baseline), and
 * PRISMATA_REVIEW at the folder holding depth-reading-palettes.txt (default core's
 * baseline/exports/review). The baseline's files are read, never written (R-64).
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync, copyFileSync, mkdtempSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const HERE = dirname(fileURLToPath(import.meta.url));
const ORIGIN = process.env.PRISMATA_ORIGIN || 'http://localhost:4321';
const BASELINE = process.env.PRISMATA_BASELINE || resolve(HERE, '../../../core-next/baseline');
const REVIEW = process.env.PRISMATA_REVIEW || resolve(HERE, '../../../core/baseline/exports/review');
const outAt = process.argv.indexOf('--out');
const OUT = outAt > 0 ? resolve(process.argv[outAt + 1]) : resolve(HERE, '../validation/conformance');
const only = process.argv.filter((a) => /^--only=/.test(a)).map((a) => a.slice(7))[0];
mkdirSync(OUT, { recursive: true });

const PALETTES = ['prism', 'fuchsia', 'ember', 'ion', 'harbor', 'cobalt', 'graphite', 'fog'];
const MODES = ['light', 'dark'];
const TOL = { px: 0.01, alpha: 1 / 255, channel: 1 }; // P-51 A, 1: exact values (0.01px, 1/255)
const DEPTH = { light: 1.0, dark: 1.5 }; // P-51 A, 3: |ΔL*| against the ruled reading

/* ---- parsing CSS values into numbers ------------------------------------------------------- */
const splitTop = (s) => { const out = []; let d = 0, cur = ''; for (const ch of s) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && d === 0) { out.push(cur.trim()); cur = ''; } else cur += ch; } if (cur.trim()) out.push(cur.trim()); return out; };
function colour(t) {
  let m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(t);
  if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)).concat(m[2] ? parseInt(m[2], 16) / 255 : 1);
  m = /^rgba?\(([^)]*)\)$/.exec(t); if (!m) return null;
  const parts = m[1].replace('/', ' ').split(/[\s,]+/).filter(Boolean).map(Number);
  return [parts[0], parts[1], parts[2], parts.length > 3 ? parts[3] : 1];
}
/* A shadow list as layers {inset, x, y, blur, spread, c}. Layers with no alpha draw nothing:
   core keeps them so every state has the same number of layers to animate between. */
function shadows(s, keepClear = false) {
  if (!s || s === 'none') return [];
  return splitTop(s.replace(/\/\*[\s\S]*?\*\//g, '')).map((l) => {
    const c = /(rgba?\([^)]*\)|#[0-9a-f]{6,8})/i.exec(l); const col = c ? colour(c[1]) : [0, 0, 0, 1];
    const nums = l.replace(c ? c[1] : '', '').replace('inset', '').trim().split(/\s+/).filter(Boolean).map(parseFloat);
    return { inset: /\binset\b/.test(l), x: nums[0] || 0, y: nums[1] || 0, blur: nums[2] || 0, spread: nums[3] || 0, c: col };
  }).filter((l) => keepClear || l.c[3] > 0);
}
const sameLayer = (a, b) => a.inset === b.inset && ['x', 'y', 'blur', 'spread'].every((k) => Math.abs(a[k] - b[k]) <= TOL.px)
  && a.c.slice(0, 3).every((v, i) => Math.abs(v - b.c[i]) <= TOL.channel) && Math.abs(a.c[3] - b.c[3]) <= TOL.alpha + 1e-9;
const layerText = (l) => `${l.inset ? 'inset ' : ''}${l.x} ${l.y} ${l.blur} ${l.spread} rgba(${l.c.map((v, i) => i < 3 ? Math.round(v) : +v.toFixed(3)).join(',')})`;
/* Compare two shadow lists: the same layers (as a set), and whether they paint in the same order.
   An outer shadow paints only outside the border box and an inset one only inside it, so order
   matters within each kind and not between them. */
function compareShadows(got, want) {
  const g = shadows(got), w = shadows(want), left = [...g], missing = [];
  for (const l of w) { const i = left.findIndex((x) => sameLayer(x, l)); if (i < 0) missing.push(layerText(l)); else left.splice(i, 1); }
  const sameSet = !missing.length && !left.length;
  const kind = (list, inset) => list.filter((l) => l.inset === inset);
  const order = sameSet && [true, false].every((k) => kind(g, k).every((l, i) => sameLayer(l, kind(w, k)[i])));
  return { sameSet, order, missing, extra: left.map(layerText), layers: [g.length, w.length] };
}
/* Any other value: its colours and numbers in order. */
function tokens(s) {
  const t = []; const re = /(rgba?\([^)]*\)|#[0-9a-f]{6,8})|(-?\d*\.?\d+)(px|%|deg)?/gi; let m;
  const clean = String(s).replace(/\/\*[\s\S]*?\*\//g, '');
  while ((m = re.exec(clean))) t.push(m[1] ? { c: colour(m[1]) } : { n: parseFloat(m[2]), u: m[3] || '' });
  return t;
}
function compareTokens(got, want) {
  const g = tokens(got), w = tokens(want);
  if (g.length !== w.length) return { same: false, why: `${g.length} parts against ${w.length}` };
  for (let i = 0; i < g.length; i++) {
    if (g[i].c && w[i].c) { if (!(g[i].c.slice(0, 3).every((v, k) => Math.abs(v - w[i].c[k]) <= TOL.channel) && Math.abs(g[i].c[3] - w[i].c[3]) <= TOL.alpha + 1e-9)) return { same: false, why: `colour ${i}` }; }
    else if (g[i].n != null && w[i].n != null) { if (Math.abs(g[i].n - w[i].n) > TOL.px) return { same: false, why: `number ${i}: ${g[i].n} against ${w[i].n}` }; }
    else return { same: false, why: `part ${i} differs in kind` };
  }
  return { same: true };
}

/* The record's button values, per palette and mode, as baseline/tools/export-css-reference.mjs
   writes them. */
/* The reference file leaves out R-44 (dark Graphite and Fog: the shell's and the face's light and
   shade at 1.6 times their strength on hover and pressed). build.js draws it (boostLayers), so it
   is applied here from the same record entry. */
const SEED = JSON.parse(readFileSync(join(BASELINE, 'record/seed.json'), 'utf8'));
const R44 = SEED.darkProposals?.ruled?.q9;
const boosted = (list, k) => splitTop(list.replace(/\/\*[\s\S]*?\*\//g, '')).map((l) => l.replace(/\/\s*([\d.]+)\s*\)/, (_, a) => `/ ${Math.min(1, +(a * k).toFixed(4))})`)).join(', ');
function reference(palette) {
  const css = readFileSync(join(BASELINE, 'handoff/reference', `${palette}.css`), 'utf8');
  const out = {};
  for (const mode of MODES) {
    const block = new RegExp(`data-prismata-mode="${mode}"\\]\\s*\\{([\\s\\S]*?)\\n\\}`).exec(css)[1];
    out[mode] = {}; for (const m of block.matchAll(/(--pr-button-[a-z-]+):\s*([\s\S]*?);/g)) out[mode][m[1]] = m[2].trim();
    if (mode === 'dark' && R44 && R44.palettes.includes(palette))
      for (const name of ['--pr-button-hover-shadow', '--pr-button-hover-face-shadow', '--pr-button-pressed-shadow']) out[mode][name] = boosted(out[mode][name], R44.boost);
    for (const [name, v] of Object.entries(out[mode])) if (/shadow$/.test(name)) {
      /* A standalone button has no border: its rim (seed control.shell.rim, the palette's rim
         role) is the top inset layer of a list whose inner layers start at the outer edge. */
      const st = /^--pr-button-(default|hover|pressed|loading)-shadow$/.exec(name);
      if (st) out[mode][`--pr-button-${st[1]}-glass`] = asDrawn(v, false);
      out[mode][name] = asDrawn(v, name !== '--pr-button-hover-face-shadow');
    }
    const rim = SEED.palettes[palette][mode].colours[SEED.control.shell.rim];
    out[mode].rimLayer = `inset 0 0 0 1px rgba(${rim.rgb.join(', ')}, ${rim.alpha})`;
  }
  return out;
}
/* What CSS must write to paint the boards' layers. Sketch paints the record's list last-on-top
   and CSS first-on-top, so the order reverses. Where a shell's rim is a 1px border in CSS (Sketch
   strokes it inside the shape), inset shadows start 1px in and a -1px spread puts them back at
   the outer edge. A standalone button draws its rim as its list's top layer instead, with no
   border and no spread. The face has no border. */
const SIGMA_PER_BLUR = 0.435; // build.js: Sketch draws a blur radius R as sigma 0.435R, CSS as R/2
const asDrawn = (list, rimmed) => splitTop(list.replace(/\/\*[\s\S]*?\*\//g, '')).reverse()
  .map((l) => (/^inset\b/.test(l) ? l.replace(/^(inset\s+\S+\s+\S+\s+)([\d.]+)px/, (m, head, b) => `${head}${+(b * 2 * SIGMA_PER_BLUR).toFixed(4)}px${rimmed ? ' -1px' : ''}`) : l)).join(', ');
/* A gradient as each renderer draws it, sampled down its length: Sketch mixes colour and alpha
   apart (straight), CSS mixes them premultiplied. Compared premultiplied, within 1/255. */
function gradientStops(css) { const body = /gradient\(([\s\S]*)\)$/.exec(css.trim())[1]; return splitTop(body).slice(1).map((p) => { const c = /(rgba?\([^)]*\)|#[0-9a-f]{6,8})/i.exec(p); return { c: colour(c[1]), at: parseFloat(p.replace(c[1], '')) / 100 }; }); }
function sample(stops, t, straight) {
  let i = stops.findIndex((s) => s.at >= t); if (i <= 0) i = Math.max(1, i < 0 ? stops.length - 1 : 1);
  const A = stops[i - 1], B = stops[i], u = B.at === A.at ? 0 : Math.min(1, Math.max(0, (t - A.at) / (B.at - A.at)));
  const a = A.c[3] + (B.c[3] - A.c[3]) * u;
  const pre = straight ? A.c.slice(0, 3).map((v, k) => (v + (B.c[k] - v) * u) * a) : A.c.slice(0, 3).map((v, k) => v * A.c[3] + (B.c[k] * B.c[3] - v * A.c[3]) * u);
  return [...pre, a];
}
function compareGradient(got, want) {
  const g = gradientStops(got), w = gradientStops(want); let worst = 0, alpha = 0;
  for (let k = 0; k <= 200; k++) { const t = k / 200, x = sample(g, t, false), y = sample(w, t, true); worst = Math.max(worst, ...[0, 1, 2].map((j) => Math.abs(x[j] - y[j]))); alpha = Math.max(alpha, Math.abs(x[3] - y[3])); }
  return { same: worst <= TOL.channel && alpha <= TOL.alpha + 1e-9, why: `premultiplied channel off by ${worst.toFixed(2)}, alpha by ${alpha.toFixed(4)}` };
}

/* ---- the page: core and nothing else -------------------------------------------------------- */
const PAGE = '.conformance.html';
writeFileSync(join(HERE, '../dist', PAGE), `<!doctype html><html lang="en" data-prismata-mode="light"><head><meta charset="utf-8">
<link rel="stylesheet" href="vendor/@prismata/core/assets/prismata-theme.css"><link rel="stylesheet" href="vendor/@prismata/core/assets/prismata.css">
<script src="vendor/@prismata/core/assets/tokens.js"></script><script src="vendor/@prismata/core/assets/prismata.js"></script>
<style>html,body{margin:0;background:#888}.panel{position:relative;width:1020px;height:580px;overflow:hidden}.disc{position:absolute;border-radius:50%}.panel>.pr-button{position:absolute}</style>
</head><body><div id="stage"></div></body></html>`);

const browser = await chromium.launch({ args: ['--use-angle=metal'] });
const page = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: 1100, height: 660 } });
await page.goto(`${ORIGIN}/${PAGE}`);
await page.evaluate(() => document.fonts.ready);
const setTheme = (palette, mode, extra = {}) => page.evaluate(([palette, mode, extra]) => {
  const root = document.documentElement; root.removeAttribute('style');
  const state = globalThis.Prismata.normalize({ palette, mode, ...extra });
  for (const [k, v] of Object.entries(globalThis.Prismata.resolve(state, mode))) root.style.setProperty(k, v);
  root.dataset.prismataMode = mode; root.dataset.prismataOverlay = state.overlay || 'glimmer';
  root.dataset.effects = state.reduced ? 'opaque' : 'full';
  return globalThis.Prismata.resolve(state, mode);
}, [palette, mode, extra]);

/* The all-palettes board's panel (Button / All palettes, document 04): 1020 x 580 of Plastic with
   two discs behind the buttons, five variants in rows, default / hover / pressed in columns. */
/* Each button at the board's own width: Sketch sizes a label's frame to whole points (Continue's is
   74pt where Chromium sets 73.4px), which moves a button's far end by up to a point. That is type
   layout, not material, so the comparison holds the geometry to the board's. */
const VARIANTS = [['neutral', '', 'Continue', 100, 124], ['primary', 'primary', 'Save changes', 196, 159], ['secondary', 'secondary', 'Share', 292, 97], ['quiet', 'quiet', 'Cancel', 388, 105], ['danger', 'danger', 'Delete', 484, 102]];
const STATES = [['default', null, 140], ['hover', 'convex', 360], ['pressed', 'dipped', 580]];
const drawPanel = () => page.evaluate(([VARIANTS, STATES]) => {
  const stage = document.getElementById('stage');
  stage.innerHTML = `<div class="panel pr-plastic"><span class="disc" style="left:220px;top:120px;width:160px;height:160px;background:var(--pr-decorative)"></span><span class="disc" style="left:690px;top:350px;width:140px;height:140px;background:var(--pr-companion)"></span>${
    VARIANTS.map(([v, cls, label, y, w]) => STATES.map(([s, st, x]) => `<button type="button" class="pr-button ${cls}" data-v="${v}" data-s="${s}" ${st ? `data-prismata-state="${st}"` : ''} style="left:${x}px;top:${y}px;width:${w}px;padding-inline:0"><span class="pr-button-face">${label}</span></button>`).join('')).join('')}</div>`;
}, [VARIANTS, STATES]);

const summary = { when: new Date().toISOString(), chromium: browser.version(), sections: {} };
const save = (name, data) => writeFileSync(join(OUT, `${name}.json`), JSON.stringify(data, null, 1));

/* ---- values ---------------------------------------------------------------------------------- */
if (!only || only === 'values') {
  const rows = []; let n = 0, same = 0, setOnly = 0;
  for (const palette of PALETTES) {
    const ref = reference(palette);
    for (const mode of MODES) {
      const resolved = await setTheme(palette, mode);
      await drawPanel(); await page.waitForTimeout(400);
      const computed = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('.pr-button[data-v="neutral"]')].map((b) => [b.dataset.s, getComputedStyle(b).boxShadow])));
      for (const [name, want] of Object.entries(ref[mode])) {
        if (name === 'rimLayer') continue;
        const got = resolved[name]; n++;
        const r = /(shadow|glass)$/.test(name) ? compareShadows(got, want) : /gradient\(/.test(want) ? compareGradient(got, want) : compareTokens(got, want);
        const ok = r.same ?? (r.sameSet && r.order); if (ok) same++; else if (r.sameSet) setOnly++;
        rows.push({ palette, mode, name, ok, ...r, got, want });
      }
      for (const [state] of STATES) {
        const name = `--pr-button-${state}-shadow`; n++;
        const want = `${ref[mode].rimLayer}, ${ref[mode][`--pr-button-${state}-glass`]}`;
        const r = compareShadows(computed[state], want); const ok = r.sameSet && r.order; if (ok) same++; else if (r.sameSet) setOnly++;
        rows.push({ palette, mode, name: `computed box-shadow, ${state}`, ok, ...r, got: computed[state], want });
      }
    }
  }
  save('values', rows);
  summary.sections.values = { checked: n, exact: same, sameLayersOtherOrder: setOnly, differ: n - same - setOnly };
  console.log(`values: ${same} of ${n} exact; ${setOnly} have the same layers in another order; ${n - same - setOnly} differ`);
}

/* ---- depth ----------------------------------------------------------------------------------- */
async function readButtons(png, boxes) {
  return page.evaluate(async ([b64, boxes]) => {
    const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const lum = (d, i) => 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]);
    const Ls = (Y) => (Y > 216 / 24389 ? 116 * Math.cbrt(Y) - 16 : (24389 / 27) * Y);
    const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
    const c = new OffscreenCanvas(img.width, img.height), x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, img.width, img.height).data, W = img.width, SC = 2;
    const band = (x0, x1, y0, y1) => { let s = 0, n = 0; for (let y = Math.round(y0 * SC); y < Math.round(y1 * SC); y++) for (let xx = Math.round(x0 * SC); xx < Math.round(x1 * SC); xx++) { s += lum(d, (y * W + xx) * 4); n++; } return s / n; };
    return boxes.map(({ X, Y, w, h, v, s }) => { const r = h / 2; return { v, s,
      ring: Ls(band(X + r, X + w - r, Y + 1.5, Y + 6)) - Ls(band(X + r, X + w - r, Y + h - 6, Y + h - 1.5)),
      pad: Ls(band(X + r, X + w - r, Y + 9, Y + 12.5)) - Ls(band(X + r, X + w - r, Y + h - 12.5, Y + h - 9)) }; });
  }, [png.toString('base64'), boxes]);
}
function ruledReading() {
  const txt = readFileSync(join(REVIEW, 'depth-reading-palettes.txt'), 'utf8'); const out = {};
  for (const m of txt.matchAll(/^(✗ |  )(\w+) (\w+)\s+(hover|pressed)\s+(ring|pad)\s+light ([+-][\d.]+)\s+dark ([+-][\d.]+) L\*/gm))
    out[`${m[2].toLowerCase()} ${m[3]} ${m[4]} ${m[5]}`] = { light: +m[6], dark: +m[7], ruledAsDrawn: m[1] === '✗ ' };
  return out;
}
if (!only || only === 'depth') {
  const ruled = ruledReading(), got = {}, sizes = new Set();
  for (const palette of PALETTES) for (const mode of MODES) {
    await setTheme(palette, mode); await drawPanel(); await page.waitForTimeout(600);
    const panel = page.locator('.panel');
    const boxes = await page.evaluate(() => { const p = document.querySelector('.panel').getBoundingClientRect();
      return [...document.querySelectorAll('.panel>.pr-button')].map((b) => { const r = b.getBoundingClientRect(); return { X: r.left - p.left, Y: r.top - p.top, w: r.width, h: r.height, v: b.dataset.v, s: b.dataset.s }; }); });
    boxes.forEach((b) => sizes.add(`${b.v} ${b.w}x${b.h}`));
    const png = await panel.screenshot({ animations: 'disabled' });
    if (palette === 'prism') writeFileSync(join(OUT, `depth-panel-prism-${mode}.png`), png);
    for (const r of await readButtons(png, boxes)) (got[`${palette} ${r.v}`] ||= {})[`${mode} ${r.s}`] = r;
  }
  const rows = []; let n = 0, signs = 0, within = 0;
  for (const [key, S] of Object.entries(got)) for (const st of ['hover', 'pressed']) for (const part of ['ring', 'pad']) {
    const want = ruled[`${key} ${st} ${part}`]; if (!want) continue; n++;
    const d = (m) => S[`${m} ${st}`][part] - S[`${m} default`][part];
    const web = { light: +d('light').toFixed(1), dark: +d('dark').toFixed(1) };
    // a reading under the noise floor has no sign to agree with (04-verification §4)
    const signOk = MODES.every((m) => Math.abs(want[m]) < DEPTH[m] || Math.sign(web[m]) === Math.sign(want[m]));
    const delta = { light: +(web.light - want.light).toFixed(1), dark: +(web.dark - want.dark).toFixed(1) };
    const inTol = MODES.every((m) => Math.abs(delta[m]) <= DEPTH[m]);
    if (signOk) signs++; if (signOk && inTol) within++;
    rows.push({ key: `${key} ${st} ${part}`, web, baseline: { light: want.light, dark: want.dark }, delta, signOk, inTol, ruledAsDrawn: want.ruledAsDrawn });
  }
  save('depth', { sizes: [...sizes].sort(), rows });
  summary.sections.depth = { readings: n, signsAgree: signs, withinTolerance: within, tolerance: DEPTH };
  console.log(`depth: ${n} readings; signs agree in ${signs}; within ±${DEPTH.light} light / ±${DEPTH.dark} dark L* in ${within}`);
}

/* ---- motion ---------------------------------------------------------------------------------- */
if (!only || only === 'motion') {
  const ref = JSON.parse(readFileSync(join(BASELINE, 'handoff/reference/loading-motion.json'), 'utf8'));
  /* The four small timing tokens run twice as long since R-42 with R-45 (changes-from-3.2.2.json);
     the reference file still gives 3.2.2's. The loop (flow) keeps its length. */
  const changes = JSON.parse(readFileSync(join(BASELINE, 'record/changes-from-3.2.2.json'), 'utf8'));
  const doubled = (k) => (Array.isArray(changes) ? changes : changes.changes || []).some((c) => c.path === `motion.${k}` && /R-42/.test(c.ruling));
  const want = Object.fromEntries(['press', 'state', 'spatial', 'exit', 'flow'].map((k) => [k, ref.tokens[k] * (doubled(k) ? 2 : 1)]));
  const rows = [];
  for (const reduced of [false, true]) {
    const p = await browser.newPage({ deviceScaleFactor: 2, viewport: { width: 800, height: 400 }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
    await p.goto(`${ORIGIN}/${PAGE}`);
    rows.push({ reduced, ...(await p.evaluate(async () => {
      const r = globalThis.Prismata.resolve(globalThis.Prismata.normalize({ palette: 'prism' }), 'light');
      for (const [k, v] of Object.entries(r)) document.documentElement.style.setProperty(k, v);
      document.getElementById('stage').innerHTML = '<div class="pr-plastic" style="padding:40px"><button class="pr-button" type="button" aria-busy="true"><span class="pr-loading-ring"></span><span class="pr-button-face">Saving</span></button>'
        + '<div class="pr-skeleton" style="width:300px;margin-top:24px;display:grid;gap:12px"><span class="pr-skeleton-item" style="height:16px"></span><span class="pr-skeleton-item" style="height:16px"></span></div></div>';
      await new Promise((f) => setTimeout(f, 400));
      const anims = document.getAnimations().filter((a) => a.playState === 'running').map((a) => { const t = a.effect.getTiming(), el = a.effect.target;
        return { name: a.animationName || a.constructor.name, on: `${el.className}${a.effect.pseudoElement || ''}`, duration: t.duration, easing: t.easing, iterations: t.iterations }; });
      const ring = anims.filter((a) => /pr-loading-ring/.test(a.on));
      const glint = anims.filter((a) => /pr-skeleton/.test(a.on));
      return { tokens: { press: r['--pr-press'], state: r['--pr-state'], spatial: r['--pr-spatial'], exit: r['--pr-exit'], flow: r['--pr-flow'] }, ring, glint };
    })) });
    await p.close();
  }
  const [full, still] = rows;
  const ms = (v) => parseFloat(v);
  const checks = [
    ['the motion tokens are the record\'s, as ruled (R-42, R-45)', Object.keys(want).every((k) => Math.abs(ms(full.tokens[k]) - want[k]) <= 0.01), `${JSON.stringify(full.tokens)} against ${JSON.stringify(want)}`],
    ['the ring turns once every flow (1200ms), linear, without end', full.ring.length > 0 && full.ring.every((a) => Math.abs(a.duration - ref.tokens.flow) <= 0.01 && a.easing === 'linear' && a.iterations === Infinity), JSON.stringify(full.ring)],
    ['one glint crosses the skeleton group, not one per shape', full.glint.length === 1, JSON.stringify(full.glint)],
    ['reduced motion: the ring holds still (R-12)', still.ring.length === 0, JSON.stringify(still.ring)],
    ['reduced motion: no glint', still.glint.length === 0, JSON.stringify(still.glint)],
  ].map(([what, ok, got]) => ({ what, ok, got }));
  save('motion', checks);
  summary.sections.motion = { checks: checks.length, pass: checks.filter((c) => c.ok).length };
  console.log(`motion: ${checks.filter((c) => c.ok).length} of ${checks.length}`); for (const c of checks.filter((x) => !x.ok)) console.log(`  ✗ ${c.what}: ${c.got.slice(0, 200)}`);
}

/* ---- overlays -------------------------------------------------------------------------------- */
if (!only || only === 'overlays') {
  const rows = [];
  for (const reduced of [false, true]) for (const mode of MODES) {
    await setTheme('prism', mode, { reduced });
    rows.push(...(await page.evaluate(([reduced, mode]) => ['glimmer', 'reverie', 'oasis', 'aura', 'sky'].map((name) => {
      // the overlay paints on its ::before; each is held to the token core publishes for it
      document.getElementById('stage').innerHTML = `<div data-prismata-overlay="${name}" style="position:relative;width:300px;height:200px"><div class="pr-overlay" style="position:absolute;inset:0"></div></div>`
        + `<div id="probe" style="width:10px;height:10px;background:var(--pr-overlay-${name}${reduced ? '-accessible' : ''})"></div>`;
      const cs = getComputedStyle(document.querySelector('.pr-overlay'), '::before'), probe = getComputedStyle(document.getElementById('probe'));
      const paint = (c) => `${c.backgroundImage} | ${c.backgroundColor}`;
      return { name, mode, reduced, paint: paint(cs), token: paint(probe), blur: cs.backdropFilter };
    }), [reduced, mode])));
  }
  // R-60: without blur or with reduced transparency each overlay is its accessible form, and nothing blurs
  // Sky is built from the atmosphere, so no single token holds it: it is held to painting something.
  // Reverie is Frost: its token is the fill, under Frost's grain. Reduced, nothing blurs.
  const EMPTY = 'none | rgba(0, 0, 0, 0)';
  const checks = rows.map((r) => ({ ...r, ok: (r.token === EMPTY ? r.paint !== EMPTY : r.paint === r.token || (r.token.startsWith('none | ') && r.paint.endsWith(r.token.slice(7)))) && (!r.reduced || !/blur/.test(r.blur)) }));
  save('overlays', checks);
  summary.sections.overlays = { checks: checks.length, pass: checks.filter((c) => c.ok).length };
  console.log(`overlays: ${checks.filter((c) => c.ok).length} of ${checks.length} paint their token (the accessible form, unblurred, when reduced)`); for (const c of checks.filter((x) => !x.ok)) console.log(`  ✗ ${c.name} ${c.mode} reduced=${c.reduced}: ${c.paint.slice(0, 80)} against ${c.token.slice(0, 80)}, blur ${c.blur}`);
}

/* ---- overlays as pixels (P-51 A, item 2: overlays within 2.0 levels) -------------------------- */
/* Each "Overlay / <name> / Prism / <mode>" board (document 01) is a page under its overlay, with a
   dialog above. Core draws the same Plastic with the overlay over it, and the two are compared
   where nothing else is drawn: every pixel more than 12pt from the frame of any layer other than
   the Plastic and the overlay itself. */
if (!only || only === 'overlays') {
  const doc = join(BASELINE, 'Prismata Baseline', '01 Foundations.sketch');
  const tmp = mkdtempSync(join(tmpdir(), 'conf-ov-')); const copy = join(tmp, 'doc.sketch'); copyFileSync(doc, copy);
  execFileSync('unzip', ['-q', '-o', copy, '-d', join(tmp, 'u')]);
  const boards = readdirSync(join(tmp, 'u', 'pages')).flatMap((f) => JSON.parse(readFileSync(join(tmp, 'u', 'pages', f), 'utf8')).layers)
    .filter((b) => /^Overlay \/ [A-Za-z]+ \/ Prism \/ (Light|Dark)$/.test(b.name));
  execFileSync('/Applications/Sketch.app/Contents/MacOS/sketchtool', ['export', 'artboards', copy, `--items=${boards.map((b) => b.do_objectID).join(',')}`, '--formats=png', '--scales=2', '--use-id-for-name', `--output=${join(tmp, 'png')}`], { stdio: 'ignore' });
  const MARGIN = 12, OVERLAY_TOL = 2.0, rows = [];
  for (const b of boards) {
    const [, name, , M] = b.name.split(' / '), mode = M.toLowerCase();
    const others = b.layers.filter((l) => l.name !== 'Plastic' && !/^Overlay \//.test(l.name)).map((l) => [l.frame.x - MARGIN, l.frame.y - MARGIN, l.frame.x + l.frame.width + MARGIN, l.frame.y + l.frame.height + MARGIN]);
    await setTheme('prism', mode);
    await page.evaluate(([name, w, h]) => { document.getElementById('stage').innerHTML = `<div id="ov" class="pr-plastic" data-prismata-overlay="${name}" style="position:relative;width:${w}px;height:${h}px;overflow:hidden"><div class="pr-overlay" style="position:absolute;inset:0"></div></div>`; }, [name.toLowerCase(), b.frame.width, b.frame.height]);
    await page.waitForTimeout(300);
    const web = (await page.locator('#ov').screenshot({ animations: 'disabled' })).toString('base64');
    const board = readFileSync(join(tmp, 'png', `${b.do_objectID}@2x.png`)).toString('base64');
    const r = await page.evaluate(async ([web, board, others]) => {
      const load = async (b64) => { const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode(); const c = new OffscreenCanvas(img.width, img.height), x = c.getContext('2d'); x.drawImage(img, 0, 0); return { d: x.getImageData(0, 0, img.width, img.height).data, W: img.width, H: img.height }; };
      const A = await load(web), B = await load(board); let sum = 0, n = 0; const signed = [0, 0, 0];
      for (let y = 0; y < Math.min(A.H, B.H); y++) for (let x = 0; x < Math.min(A.W, B.W); x++) {
        const px = x / 2, py = y / 2; if (others.some(([x0, y0, x1, y1]) => px >= x0 && px < x1 && py >= y0 && py < y1)) continue;
        const ia = (y * A.W + x) * 4, ib = (y * B.W + x) * 4;
        sum += (Math.abs(A.d[ia] - B.d[ib]) + Math.abs(A.d[ia + 1] - B.d[ib + 1]) + Math.abs(A.d[ia + 2] - B.d[ib + 2])) / 3; n++;
        for (let k = 0; k < 3; k++) signed[k] += A.d[ia + k] - B.d[ib + k];
      }
      return { mean: +(sum / n).toFixed(2), pixels: n, signed: signed.map((v) => +(v / n).toFixed(1)) };
    }, [web, board, others]);
    rows.push({ name, mode, ...r, ok: r.mean <= OVERLAY_TOL });
  }
  save('overlay-pixels', rows);
  summary.sections.overlayPixels = { of: rows.length, within: rows.filter((r) => r.ok).length, tolerance: OVERLAY_TOL };
  console.log(`overlays as pixels: ${rows.filter((r) => r.ok).length} of ${rows.length} within ${OVERLAY_TOL} levels`); for (const r of rows) console.log(`  ${r.ok ? '✓' : '✗'} ${r.name} ${r.mode}: ${r.mean} levels over ${r.pixels} pixels (signed ${r.signed.join(', ')})`);
}

/* ---- glass ----------------------------------------------------------------------------------- */
if (!only || only === 'glass') {
  const doc = join(BASELINE, 'Prismata Baseline', '04 Actions and inputs.sketch');
  const tmp = mkdtempSync(join(tmpdir(), 'conf-glass-')); const copy = join(tmp, 'doc.sketch'); copyFileSync(doc, copy);
  execFileSync('unzip', ['-q', '-o', copy, '-d', join(tmp, 'u')]);
  const pages = readdirSync(join(tmp, 'u', 'pages')).map((f) => JSON.parse(readFileSync(join(tmp, 'u', 'pages', f), 'utf8')));
  const boards = pages.flatMap((p) => p.layers).filter((b) => /^Button \/ All palettes \/ (Light|Dark)$/.test(b.name));
  execFileSync('/Applications/Sketch.app/Contents/MacOS/sketchtool', ['export', 'artboards', copy, `--items=${boards.map((b) => b.do_objectID).join(',')}`, '--formats=png', '--scales=2', `--output=${join(tmp, 'png')}`], { stdio: 'ignore' });
  const pngs = []; (function walk(d) { for (const f of readdirSync(d, { withFileTypes: true })) { const p = join(d, f.name); if (f.isDirectory()) walk(p); else if (p.endsWith('.png')) pngs.push(p); } })(join(tmp, 'png'));
  const pngOf = (mode) => readFileSync(pngs.find((p) => p.includes('All palettes') && p.includes(mode === 'dark' ? 'Dark' : 'Light'))).toString('base64');
  const origin = Object.fromEntries(boards[0].layers.filter((l) => /^Palette \//.test(l.name)).map((l) => [l.name.slice(10).toLowerCase(), [l.frame.x, l.frame.y]]));
  await page.addScriptTag({ url: `${ORIGIN}/vendor/@prismata/core/assets/core/fidelity.js` });
  await page.addStyleTag({ url: `${ORIGIN}/vendor/@prismata/core/assets/prismata-fidelity.css` });
  const rows = [];
  for (const mode of MODES) {
    const board = pngOf(mode);
    for (const palette of PALETTES) {
      await setTheme(palette, mode); await drawPanel();
      await page.evaluate(() => { const F = globalThis.PrismataCore.fidelity, st = document.getElementById('stage'); F.applyFidelity(st, 'full'); F.enhance(st); });
      await page.waitForTimeout(700);
      const boxes = await page.evaluate(() => { const pr = document.querySelector('.panel').getBoundingClientRect(); return [...document.querySelectorAll('.panel>.pr-button')].map((e) => { const r = e.getBoundingClientRect(); return { x: r.left - pr.left, y: r.top - pr.top, w: r.width, h: r.height, v: e.dataset.v, s: e.dataset.s, bent: e.hasAttribute('data-pr-bend') }; }); });
      const web = (await page.locator('.panel').screenshot({ animations: 'disabled' })).toString('base64');
      const [ox, oy] = origin[palette];
      const res = await page.evaluate(async ([web, board, boxes, ox, oy]) => {
        const load = async (b64) => { const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode(); const c = new OffscreenCanvas(img.width, img.height), x = c.getContext('2d'); x.drawImage(img, 0, 0); return { d: x.getImageData(0, 0, img.width, img.height).data, W: img.width }; };
        const A = await load(web), B = await load(board);
        return boxes.map((bx) => {
          const r = bx.h / 2, sum = { rim: [0, 0], outer: [0, 0], inside: [0, 0] };
          for (let yy = 0; yy < bx.h * 2; yy++) for (let xx = 0; xx < bx.w * 2; xx++) {
            const px = xx / 2, py = yy / 2, cx = Math.min(Math.max(px, r), bx.w - r), dist = r - Math.hypot(px - cx, py - r);
            if (dist < 0.5) continue;
            if (dist > 10 && px > 22 && px < bx.w - 22 && py > 12 && py < bx.h - 12) continue;
            const ia = ((Math.round(bx.y * 2) + yy) * A.W + Math.round(bx.x * 2) + xx) * 4, ib = ((Math.round((oy + bx.y) * 2) + yy) * B.W + Math.round((ox + bx.x) * 2) + xx) * 4;
            const d = (Math.abs(A.d[ia] - B.d[ib]) + Math.abs(A.d[ia + 1] - B.d[ib + 1]) + Math.abs(A.d[ia + 2] - B.d[ib + 2])) / 3;
            const k = dist <= 2 ? 'rim' : dist <= 10 ? 'outer' : 'inside'; sum[k][0] += d; sum[k][1]++;
            if (k === 'rim') { sum.outer[0] += d; sum.outer[1]++; }
          }
          const m = (k) => +(sum[k][0] / Math.max(1, sum[k][1])).toFixed(2);
          return { v: bx.v, s: bx.s, bent: bx.bent, outer: m('outer'), rim: m('rim'), inside: m('inside') };
        });
      }, [web, board, boxes, ox, oy]);
      for (const x of res) rows.push({ mode, palette, ...x });
    }
  }
  const GLASS = { outer: 1.3, inside: 0.7 }; // P-51 A, item 2 (levels of 255)
  const mean = (l, k) => +(l.reduce((a, x) => a + x[k], 0) / l.length).toFixed(2);
  const by = (key) => Object.fromEntries([...new Set(rows.map((x) => x[key]))].map((v) => [v, Object.fromEntries(MODES.map((m) => { const l = rows.filter((x) => x[key] === v && x.mode === m); return [m, { outer: mean(l, 'outer'), rim: mean(l, 'rim'), inside: mean(l, 'inside') }]; }))]));
  const result = { tolerance: GLASS, bent: rows.filter((x) => x.bent).length, of: rows.length, byMode: Object.fromEntries(MODES.map((m) => { const l = rows.filter((x) => x.mode === m); return [m, { outer: mean(l, 'outer'), rim: mean(l, 'rim'), inside: mean(l, 'inside'), within: l.filter((x) => x.outer <= GLASS.outer && x.inside <= GLASS.inside).length, of: l.length }]; })), byState: by('s'), byVariant: by('v'), rows };
  save('glass', result);
  summary.sections.glass = { bent: result.bent, of: result.of, byMode: result.byMode };
  for (const m of MODES) { const b = result.byMode[m]; console.log(`glass ${m}: outer 10pt ${b.outer} (rim ${b.rim}), inside ${b.inside} levels; ${b.within} of ${b.of} shells within ${GLASS.outer} / ${GLASS.inside}`); }
}

save('summary', summary);
await browser.close();
