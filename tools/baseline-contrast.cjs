/* Ported from core's tools/baseline-contrast.cjs (4.0), against the installed package. */
/* The contrast pairs the Sketch baseline states, measured on what core resolves.
 *
 * The baseline chose its palettes by these 40 pairs, each on the ground it is drawn on:
 * a Haze card is Haze over Resin over the canvas. The table is `contrastTable` in
 * `baseline/tools/palette-design.mjs`, and `tests/record.test.mjs` holds the two equal. */
const { contrast } = require('../node_modules/@prismata/core/assets/prismata.js');

const TEXT = 4.5;
const CONTROL = 3;

const parse = (css) => {
  const rgba = /^rgba?\(([^)]+)\)$/.exec(css);
  if (!rgba) return [...[1, 3, 5].map((i) => parseInt(css.slice(i, i + 2), 16)), 1];
  const [r, g, b, a = 1] = rgba[1].split(',').map(Number);
  return [r, g, b, a];
};
const hex = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
/** A colour, at its own alpha or the one given, over an opaque ground. */
const over = (css, ground, alpha) => {
  const [r, g, b, own] = parse(css);
  const under = parse(ground);
  return hex([r, g, b].map((v, i) => v * (alpha ?? own) + under[i] * (1 - (alpha ?? own))));
};

/** `[{ pair, floor, foreground, background, ratio }]` for one resolved palette and mode. */
function pairs(tokens) {
  const t = (name) => tokens[`--pr-${name}`];
  const rows = [];
  const add = (pair, foreground, background, floor) =>
    rows.push({ pair, floor, foreground, background, ratio: contrast(foreground, background) });

  const canvas = t('canvas');
  const surface = t('surface');
  const resin = over(t('resin-fill'), canvas);
  const haze = over(t('haze-fill'), resin);
  const ownHaze = over(t('haze-own-fill'), resin);
  const grounds = [['canvas', canvas], ['surface', surface], ['surface-alt', t('surface-alt')]];

  for (const [name, ground] of [...grounds, ['Haze card on Resin', haze]]) {
    add(`text on ${name}`, t('text'), ground, TEXT);
    add(`muted on ${name}`, t('muted'), ground, TEXT);
  }
  add('text on Haze over black (core check)', t('text'), over(surface, '#000000', 0.79), TEXT);
  add('text on Haze over white (core check)', t('text'), over(surface, '#ffffff', 0.79), TEXT);
  add('content-muted on Haze card', t('content-muted'), haze, TEXT);
  add('field value (text) on its Haze well', t('text'), haze, TEXT);
  add('field placeholder (muted) on its Haze well', t('muted'), haze, TEXT);
  for (const role of ['primary', 'secondary', 'primary-soft', 'secondary-soft']) add(`on-${role} on ${role}`, t(`on-${role}`), t(role), TEXT);
  add('on-primary-soft on own Haze (haze-own-fill)', t('on-primary-soft'), ownHaze, TEXT);
  add('neutral button label (text) on Haze pad', t('text'), haze, TEXT);
  for (const [name, ground] of grounds) {
    for (const role of ['primary', 'secondary', 'outline']) add(`${role} on ${name}`, t(role), ground, CONTROL);
  }
  add('primary on primary-soft (control marker)', t('primary'), t('primary-soft'), CONTROL);
  add('secondary on secondary-soft', t('secondary'), t('secondary-soft'), CONTROL);
  add('focus-core on canvas', t('focus-core'), canvas, CONTROL);
  add('focus-core on Haze card', t('focus-core'), haze, CONTROL);
  add('Frost scrollbar thumb on surface', over(t('scrollbar-frost-thumb'), surface), surface, CONTROL);
  add('Resin scrollbar thumb on surface', over(t('scrollbar-resin-thumb'), surface), surface, CONTROL);
  for (let i = 1; i <= 6; i += 1) add(`chart-series-${i} on surface`, t(`chart-series-${i}`), surface, CONTROL);
  return rows;
}

module.exports = { pairs };
