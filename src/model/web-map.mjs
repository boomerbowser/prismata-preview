/* How the web draws Prismata's component model.
 *
 * Core publishes the model in Prismata's own terms (@prismata/core/components): parts,
 * surfaces by id, roles, per-part state changes. Nothing in it is HTML or CSS. This map is
 * the web's reading of it, and it lives here, in the site, the way a SwiftUI or Compose
 * library keeps its own: which element a role becomes, which of core's classes draws a
 * surface or a pattern, and how a held state is shown. Written to become Prismata Vue.
 *
 * Stand-in words and glyphs are the baseline's own (the builder's), layout text that a
 * product replaces. */

/* A role becomes an element and, where the element does not say it, an ARIA role
   (platforms/web.json, roles). */
export const ROLE = {
  action: { element: 'button', attrs: { type: 'button' } },
  container: { element: 'div', attrs: { role: 'group' } },
};

/* The button pattern: core's .pr-button and its face span. A variant is a class. */
export const VARIANT_CLASS = { neutral: '', primary: 'primary', secondary: 'secondary', quiet: 'quiet', danger: 'danger' };

/* A component built on a shared plane (a Plane part of the button pattern, with segments)
   is core's .pr-group: one plane, hairlines between its controls. */
export const PLANE_CLASS = 'pr-group';

/* A family held for display (P-40 A, and focus and signal for the specimens). Rest and
   content draw nothing of their own. */
export const HELD = { rest: null, content: null, convex: 'convex', dipped: 'dipped', focus: 'focus', quiet: 'quiet', held: 'held', signal: 'signal', lift: 'lift', raised: 'raised', selected: 'selected' };

/* Glyphs: core's icons. `sprite` is a symbol in assets/icons.svg; `file` an icon in assets/icons/. */
export const GLYPHS = { plus: { file: 'plus' }, close: { file: 'x' }, copy: { file: 'copy' }, check: { sprite: 'check' }, alert: { sprite: 'alert' }, chevron: { sprite: 'chevron' } };

/* The baseline's stand-in content for each component: words and glyphs by part and state. */
export const CONTENT = {
  button: { Label: 'Continue' },
  'icon-button': { Icon: 'plus', name: 'Add' },
  'close-button': { Icon: 'close', name: 'Close' },
  'floating-action': { Icon: 'plus', Label: 'New report', name: 'New report' },
  'copy-button': { Icon: { copied: 'check', error: 'alert', '*': 'copy' }, Label: { copied: 'Copied', error: 'Couldn’t copy', '*': 'Copy' } },
  'button-group': { 'Segment 1': 'Day', 'Segment 2': 'Week', 'Segment 3': 'Month', name: 'Range' },
  'split-button': { Action: 'Export', Disclosure: 'chevron', name: 'Export' },
  'action-bar': { Count: '3 selected', Move: 'Move', Clear: 'close', name: 'Selection actions' },
  'speed-dial': { 'Action Photo': 'Photo', 'Action File': 'File', 'Action Link': 'Link', Trigger: { open: 'close', '*': 'plus' }, name: 'Create' },
};

export function content(id, part, state) {
  const v = (CONTENT[id] || {})[part];
  if (v && typeof v === 'object') return state in v ? v[state] : v['*'];
  return v;
}
