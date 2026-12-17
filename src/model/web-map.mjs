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
  overlay: { element: 'div', attrs: { role: 'dialog' } },
  display: { element: 'span', attrs: { 'aria-hidden': 'true' } },
  navigation: { element: 'a', attrs: { href: '#' } },
};

/* A frame is the class core draws its surface with. A Haze fill is .pr-haze, raised where the
   model says so. */
export const FRAME_CLASS = { frost: 'pr-frost', dialog: 'pr-dialog', 'resin-panel': 'pr-resin panel', resin: 'pr-resin' };

/* Where a layered component's parts sit over its scene (layout, the web's own placing). */
export const PLACE = { dialog: { Frame: 'centre' }, drawer: { Panel: 'end' }, 'context-menu': { Panel: 'end' } };

/* The button pattern: core's .pr-button and its face span. A variant is a class. */
export const VARIANT_CLASS = { neutral: '', primary: 'primary', secondary: 'secondary', quiet: 'quiet', danger: 'danger' };

/* A component built on a shared plane (a Plane part of the button pattern, with segments)
   is core's .pr-group: one plane, hairlines between its controls. */
export const PLANE_CLASS = 'pr-group';

/* A family held for display (P-40 A, and focus and signal for the specimens). Rest and
   content draw nothing of their own. */
export const HELD = { rest: null, content: null, convex: 'convex', dipped: 'dipped', focus: 'focus', quiet: 'quiet', held: 'held', signal: 'signal', lift: 'lift', raised: 'raised', selected: 'selected' };

/* Glyphs: core's icons. `sprite` is a symbol in assets/icons.svg; `file` an icon in assets/icons/. */
export const GLYPHS = { plus: { file: 'plus' }, close: { file: 'x' }, copy: { file: 'copy' }, check: { sprite: 'check' }, alert: { sprite: 'alert' }, chevron: { sprite: 'chevron' }, info: { sprite: 'info' } };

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
  dialog: { Title: 'Publish this report?', Body: 'Everyone in Atlas will see it.', Cancel: 'Cancel', Confirm: 'Publish', name: 'Publish this report?' },
  drawer: { Label: 'Filters', Close: 'close', Row: ['Status', 'Owner', 'Date'], name: 'Filters' },
  menu: { Trigger: 'Actions', 'Item 1': 'Rename', 'Item 2': 'Duplicate', 'Item 3': 'Archive', Check: 'check', name: 'Actions' },
  'context-menu': { Item: ['Open', 'Copy link', 'Rename'], name: 'Actions for this report' },
  popover: { Trigger: 'Share', Title: 'Share this report', Body: 'Anyone with the link can view.', name: 'Share this report' },
  'hover-card': { Trigger: 'Meridian Digital', Title: 'Meridian Digital', Body: 'Design studio, 12 members', name: 'Meridian Digital' },
  tooltip: { Trigger: 'info', Text: 'More about this setting', name: 'More about this setting' },
  'floating-window': { Title: 'Inspector', Close: 'close', Body: { resizing: 'Width 270, height 148', '*': 'Width 240, height 124' }, name: 'Inspector' },
  'overlay-arrow': { name: 'Overlay arrow' },
};

/* Product content, drawn as the baseline's stand-ins. */
export const STAND_IN = {
  scene: { title: 'Quarterly report', body: 'Revenue grew across every region.', action: 'Publish' },
  anchor: { text: 'Meridian Digital' },
};

export function content(id, part, state, index) {
  const v = (CONTENT[id] || {})[part];
  if (Array.isArray(v)) return v[index || 0];
  if (v && typeof v === 'object') return state in v ? v[state] : v['*'];
  return v;
}
