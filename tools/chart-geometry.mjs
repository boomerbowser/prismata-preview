/* The charts' geometry, read from the baseline's 08 Charts document (R-64: read, never edited).
 *
 * A chart is a drawing: where its bars stand, the path its line takes, which series colour a
 * segment wears. The component model says which parts a chart has; this says where the board
 * draws each one, so a chart's specimen draws the same picture with core's materials and ink.
 * For every chart, state and mode it lists the cell's leaves in drawing order: the frame
 * (relative to the cell), a corner radius, an SVG path for shapes that are not boxes, the
 * fill and stroke (a gradient border's stops too) as core's token where one matches, read
 * from the light and the dark boards each, and the words
 * and type of text. State layers (a hover face, a focus ring) are listed too, marked as such.
 *
 *   node tools/chart-geometry.mjs   (writes src/model/chart-geometry.json)
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const BASELINE = process.env.PRISMATA_BASELINE || resolve(HERE, '../../../core-next/baseline/Prismata Baseline');
const tmp = mkdtempSync(join(tmpdir(), 'pr-chartgeo-'));
// the unzipped pages are this run's alone (a document's pages run to hundreds of MB): gone when it ends
process.on('exit', () => rmSync(tmp, { recursive: true, force: true }));
execFileSync('unzip', ['-q', '-o', join(BASELINE, '08 Charts.sketch'), 'pages/*', '-d', tmp]);
const STATE_LAYERS = new Set(['Face', 'Focus halo', 'Focus core', 'Haze raised', 'Dipped', 'Selected tint']);
const SKIP = new Set(['Grain', 'Note', 'Transition note']);
// core's colours, light and dark, so a board colour becomes the token it is
const theme = readFileSync(resolve(HERE, '../node_modules/@prismata/core/assets/prismata-theme.css'), 'utf8');
const blocks = { light: theme.split(':root[data-prismata-mode="dark"]')[0], dark: theme.split(':root[data-prismata-mode="dark"]')[1] || '' };
const tokens = {};
for (const [mode, css] of Object.entries(blocks)) for (const m of css.matchAll(/(--pr-[a-z0-9-]+):\s*(#[0-9A-Fa-f]{6})\b/g)) (tokens[mode] ||= {})[m[2].toUpperCase()] ||= m[1];
const hex = (c) => '#' + ['red', 'green', 'blue'].map((k) => Math.round(c[k] * 255).toString(16).padStart(2, '0')).join('').toUpperCase();
const paint = (c, mode) => {
  const h = hex(c), a = Math.round(c.alpha * 1000) / 1000, t = (tokens[mode] || {})[h];
  const base = t ? `var(${t})` : h;
  return a >= 0.999 ? base : t ? `color-mix(in srgb, ${base} ${Math.round(a * 1000) / 10}%, transparent)` : h + Math.round(a * 255).toString(16).padStart(2, '0');
};
const pt = (s) => s.replace(/[{}]/g, '').split(',').map(Number);
function pathOf(l) {
  if (!l.points || !l.points.length) return null;
  const W = l.frame.width, H = l.frame.height, P = l.points, xy = (s) => { const [x, y] = pt(s); return [Math.round(x * W * 100) / 100, Math.round(y * H * 100) / 100]; };
  let d = `M${xy(P[0].point).join(' ')}`;
  for (let i = 1; i <= P.length - (l.isClosed ? 0 : 1); i++) {
    const a = P[i - 1], b = P[i % P.length];
    if (a.hasCurveFrom || b.hasCurveTo) d += `C${xy(a.curveFrom).join(' ')} ${xy(b.curveTo).join(' ')} ${xy(b.point).join(' ')}`;
    else d += `L${xy(b.point).join(' ')}`;
  }
  return l.isClosed ? d + 'Z' : d;
}
const out = {};
for (const f of readdirSync(join(tmp, 'pages'))) {
  const page = JSON.parse(readFileSync(join(tmp, 'pages', f), 'utf8'));
  if (page.name !== 'Charts') continue;
  for (const board of page.layers) {
    const mode = /Dark$/.test(board.name) ? 'dark' : 'light';
    if (!/^Charts \/ Prism \//.test(board.name)) continue;
    for (const cell of board.layers) {
      const m = /^Comp \/ ([^/]+) \/ (.+)$/.exec(cell.name);
      if (!m) continue;
      const leaves = [];
      (function walk(n, ox, oy, op) {
        for (const l of n.layers || []) {
          const x = ox + l.frame.x, y = oy + l.frame.y, o = op * ((l.style && l.style.contextSettings && l.style.contextSettings.opacity) ?? 1);
          if (l.isVisible === false || SKIP.has(l.name)) continue;
          if (l.layers && l.layers.length && l._class !== 'shapeGroup') { walk(l, x, y, o); continue; }
          const st = l.style || {}, fills = (st.fills || []).filter((q) => q.isEnabled), borders = (st.borders || []).filter((q) => q.isEnabled);
          const e = { name: l.name, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, w: Math.round(l.frame.width * 10) / 10, h: Math.round(l.frame.height * 10) / 10 };
          if (STATE_LAYERS.has(l.name)) e.layer = true;
          if (o < 0.999) e.opacity = Math.round(o * 100) / 100;
          const r = l.fixedRadius || (l.points && l.points[0] && l.points[0].cornerRadius);
          if (r) e.r = r;
          if (l._class === 'oval') e.r = 'round';
          if (l._class === 'shapePath' || l._class === 'shapeGroup') e.d = pathOf(l._class === 'shapeGroup' ? l.layers[0] : l);
          if (fills.length && fills[0].fillType === 0) e.fill = paint(fills[0].color, mode);
          if (fills.length && fills[0].fillType === 1) { const g = fills[0].gradient; e.gradient = { from: pt(g.from), to: pt(g.to), stops: g.stops.map((s) => [Math.round(s.position * 100), paint(s.color, mode)]) }; }
          if (borders.length && borders[0].fillType === 1) { const g = borders[0].gradient; e.stroke = [null, borders[0].thickness]; e.strokeGradient = { type: ['linear', 'radial', 'angular'][g.gradientType] || 'linear', stops: g.stops.map((s) => [Math.round(s.position * 1000) / 10, paint(s.color, mode)]) }; }
          else if (borders.length) e.stroke = [paint(borders[0].color, mode), borders[0].thickness];
          // a hover face's own shadows are what feather it past the mark (a 12pt blur above and below)
          const shadows = (st.shadows || []).filter((q) => q.isEnabled);
          if (shadows.length && STATE_LAYERS.has(l.name)) e.shadow = shadows.map((q) => `${q.offsetX}px ${q.offsetY}px ${q.blurRadius}px ${q.spread}px ${paint(q.color, mode)}`).join(', ');
          if (l.attributedString) {
            const a = l.attributedString.attributes[0].attributes, fd = a.MSAttributedStringFontAttribute.attributes;
            e.text = l.attributedString.string; e.size = fd.size; e.weight = Object.values(fd.variation || {})[0] || 400;
            if (a.MSAttributedStringColorAttribute) e.ink = paint(a.MSAttributedStringColorAttribute, mode);
            e.align = ['start', 'end', 'center'][(a.paragraphStyle || {}).alignment || 0] || 'start';
          }
          leaves.push(e);
        }
      })(cell, -cell.frame.x + cell.frame.x, 0, 1);
      const minX = Math.min(...leaves.map((q) => q.x)), minY = Math.min(...leaves.map((q) => q.y));
      for (const q of leaves) { q.x = Math.round((q.x - minX) * 10) / 10; q.y = Math.round((q.y - minY) * 10) / 10; }
      ((out[m[1]] ||= {})[m[2]] ||= {})[mode] = { w: Math.max(...leaves.map((q) => q.x + q.w)), h: Math.max(...leaves.map((q) => q.y + q.h)), leaves };
    }
  }
}
writeFileSync(resolve(HERE, '../src/model/chart-geometry.json'), JSON.stringify(out) + '\n');
console.log(`chart geometry: ${Object.keys(out).length} charts`);
