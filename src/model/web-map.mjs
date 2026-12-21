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
  'text-entry': { element: 'div', attrs: { role: 'group' } },
  choice: { element: 'div', attrs: { role: 'group' } },
  toggle: { element: 'div', attrs: { role: 'group' } },
  range: { element: 'div', attrs: { role: 'group' } },
  /* a specimen is on the page from the start, so its live region announces nothing */
  status: { element: 'div', attrs: { role: 'status' } },
};

/* A status whose parts core draws as one element: its track and its fill are .pr-progress,
   its ring track and arc .pr-progress-ring, a loader's two layers .pr-loader, a meter's track
   the .pr-meter its segments stand in. `at` is the part the element stands at, `with` the
   parts it draws too, `holds` the siblings that stand inside it (a ring's reading). The share
   is the builder's (build.js progressCell, ringCell): all when complete, 45% at an error, else
   62%; none while the length is unknown. */
const ring = (more) => ({ with: ['Value arc', 'Activity track', 'Activity arc'], holds: ['Reading', 'Check', 'Cross'], cls: 'pr-progress-ring', role: 'progressbar', ...more });
const loader = (more) => ({ with: ['Activity track', 'Activity arc', 'Arc'], cls: 'pr-loader', ...more });
export const DRAWN_AS = {
  progress: [{ at: ['Track'], with: ['Fill', 'Still segment'], cls: 'pr-progress', role: 'progressbar' }],
  'ring-progress': [ring({ at: ['Track', 'Activity'] })],
  'semi-circle-progress': [ring({ at: ['Half ring'], with: ['Track', 'Value arc', 'Activity', 'Activity track', 'Activity arc'], cls: 'pr-progress-ring half' })],
  loader: [loader({ at: ['Track'] })],
  'loading-overlay': [loader({ at: ['Activity'], cls: 'pr-loader a-model-loader-small' })],
  'meter-group': [{ at: ['Meter'], with: ['Track'], cls: 'pr-meter', role: 'img' }],
  /* a link is core's <a>: its text, the underline core draws, and an arrow when it leaves the site */
  anchor: [{ at: ['Link'], with: ['Underline'], holds: ['Link', 'External'], cls: 'a-model-link', element: 'a', attrs: { href: '#', tabindex: '-1' } }],
  /* the first page is core's button, its tint the pressed button's: current at rest */
  pagination: [{ at: ['Page 1'], with: ['Shell', 'Light', 'Pad', 'Tint', 'Label'], cls: 'pr-button a-model-page', element: 'button', attrs: { type: 'button', tabindex: '-1', inert: '' }, pressed: ['default', 'disabled', 'hover', 'focus'] }],
  /* each crumb is core's link with the underline it draws */
  breadcrumbs: [1, 2].map((n) => ({ at: [`Crumb ${n}`], with: ['Underline'], cls: 'a-model-link', element: 'a', attrs: { href: '#', tabindex: '-1' } })),
  /* core's navigation entry: one link wearing its fill and its location dot (05 Navigation) */
  /* the rail's destinations are core's entries: the first is current (its dot) when expanded and
     selected when narrow or collapsed; narrow stacks each glyph over its label */
  'nav-rail': [1, 2, 3, 4].map((n) => ({ at: [`Destination ${n}`], with: ['Fill', 'Tint', 'Location dot'], cls: 'pr-nav-item', element: 'a', attrs: { href: '#', tabindex: '-1' }, current: n === 1 ? ['expanded'] : [], selected: n === 1 ? ['narrow', 'collapsed'] : [], clsIn: { narrow: 'stacked' } })),
  /* bottom navigation: core's stacked entries on their Haze fills; selected dips under the tint,
     pressed dips without it */
  'bottom-navigation': [1, 2, 3].map((n) => ({ at: [`Destination ${n}`], with: ['Chosen', 'Fill', 'Tint'], cls: 'pr-nav-item stacked a-model-tile', element: 'a', attrs: { href: '#', tabindex: '-1' }, selected: n === 1 ? ['at-rest', 'pressed', 'focus-visible'] : n === 2 ? ['selected'] : [], clsIn: n === 2 ? { pressed: 'stacked a-model-tile a-model-pressed' } : {} })),
  /* the app shell's sidebar holds core's navigation entries (07 Layout): the first selected, its
     Resin shell and tint, in both widths; `within` keeps the rule off the dock's destinations */
  'app-shell': [1, 2, 3].map((n) => ({ within: 'Sidebar', at: [`Destination ${n}`], with: ['Fill', 'Tint'], holds: [], cls: 'pr-nav-item', element: 'a', attrs: { href: '#', tabindex: '-1' }, selected: n === 1 ? ['expanded', 'collapsed'] : [] })),
  /* gradient text is its glyphs with the palette's gradient clipped to them */
  /* a filter chip is core's button, pressed (its tint) when applied */
  'filter-panel': ['Chip S', 'Chip M', 'Chip L', 'Chip Navy', 'Chip Sand'].map((c) => ({ at: [c], with: ['Shell', 'Light', 'Pad', 'Tint', 'Label'], cls: 'pr-button pr-applied a-model-chip', element: 'button', attrs: { type: 'button', tabindex: '-1' }, pressed: ['Chip M', 'Chip Sand'].includes(c) ? ['applied'] : [] })),
  'gradient-text': [{ at: ['Glyph mask'], with: ['Palette gradient'], cls: 'a-model-gradient-text', element: 'span' }],
  'nav-link': [{ at: ['Fill', 'Icon'], with: ['Fill', 'Location dot'], holds: ['Icon', 'Label'], cls: 'pr-nav-item', element: 'a', attrs: { href: '#', tabindex: '-1' }, current: ['current'], disabled: ['disabled'] }],
};
export const shareOf = (st) => (st === 'indeterminate' ? null : st === 'complete' ? 100 : st === 'error' ? 45 : 62);
/* a meter's shares (build.js meterCell) */
export const METER = { 'Segment 1': 45, 'Segment 2': 30, 'Segment 3': 15 };

/* Where a native control draws parts of the model. On the web a text field is a native
   <input> in core's field shell: the one element draws the well, the caret and the value, as
   a checkbox draws its box, well and mark. Each rule names the part the control stands at
   (at), the sibling parts it draws too (with) or that it draws everything inside it (whole),
   the element and its attributes, and the element its holding segment becomes (hold). The
   element carries every part it draws in data-part, joined with " + ". */
const field = (type, more) => Object.assign({ at: 'Well', with: ['Flat well', 'Caret', 'Value'], element: 'input', attrs: { type } }, more || {});
const area = { at: 'Well', with: ['Flat well', 'Caret', 'Value'], element: 'textarea', attrs: { rows: 3 } };
const box = (type) => ({ at: 'Shell', whole: true, element: 'input', attrs: { type }, hold: 'label' });
const range = { at: 'Track', with: ['Fill', 'Thumb', 'Start'], element: 'input', attrs: { type: 'range' } };
export const NATIVE = {
  'text-input': [field('email')], textarea: [area], 'number-input': [field('text', { attrs: { type: 'text', inputmode: 'numeric' } })],
  'password-input': [field('password')], 'search-input': [field('search')], 'mask-input': [field('tel')], 'json-input': [Object.assign({}, area, { attrs: { rows: 2, class: 'a-model-json' } })],
  'pin-input': [{ at: 'Shell', whole: true, element: 'input', attrs: { type: 'text', inputmode: 'numeric', maxlength: 1 }, hold: 'span' }],
  'tags-input': [field('text')], 'token-field': [field('text')], 'color-input': [field('text')], 'date-input': [field('text')], 'time-input': [field('text')],
  'rich-text-surface': [{ at: 'Well', with: ['Flat well', 'Selection', 'Value'], element: 'div', attrs: { class: 'pr-editor', role: 'textbox', 'aria-multiline': 'true' } }],
  mentions: [field('text')], select: [field('text', { attrs: { role: 'combobox', inputmode: 'none' } })], 'native-select': [{ at: 'Well', with: ['Caret', 'Value'], element: 'select', attrs: {} }],
  combobox: [field('text', { attrs: { role: 'combobox' } })], autocomplete: [field('text', { attrs: { role: 'combobox' } })], 'multi-select': [field('text', { attrs: { role: 'combobox' } })],
  cascader: [field('text', { attrs: { role: 'combobox', inputmode: 'none' } })], 'date-time-picker': [field('text')],
  checkbox: [box('checkbox')], radio: [box('radio')], 'checkbox-group': [box('checkbox')], 'radio-group': [box('radio')],
  switch: [{ at: 'Track', whole: true, element: 'input', attrs: { type: 'checkbox', role: 'switch' } }],
  slider: [range], 'range-slider': [range, { at: 'End', element: 'input', attrs: { type: 'range' } }], 'color-slider': [Object.assign({}, range, { attrs: { type: 'range', class: 'a-model-hue' } })],
  'color-swatch': [{ at: 'Swatch', whole: true, element: 'button', attrs: { type: 'button', class: 'pr-swatch' } }],
  'color-swatch-picker': ['Swatch 1', 'Swatch 2', 'Swatch 3', 'Swatch 4'].map((at) => ({ at, whole: true, element: 'button', attrs: { type: 'button', class: 'pr-swatch' } })),
  'form-field': [field('text', { with: ['Value'] })], fieldset: [field('text', { with: ['Value'] })],
  /* commerce: core's fields, radios and swatches */
  'quantity-stepper': [field('text', { with: ['Quantity'], attrs: { type: 'text', inputmode: 'numeric' } })], 'coupon-input': [field('text')], 'address-form': [field('text'), field('text', { at: 'Postcode well' })],
  'sort-select': [field('text', { attrs: { role: 'combobox', inputmode: 'none' } })],
  'payment-method': [{ at: 'Radio', whole: true, element: 'input', attrs: { type: 'radio' } }], 'shipping-selector': [{ at: 'Radio', whole: true, element: 'input', attrs: { type: 'radio' } }],
  'variant-selector': ['Swatch 1', 'Swatch 2', 'Swatch 3'].map((at) => ({ at, whole: true, element: 'button', attrs: { type: 'button', class: 'pr-swatch' } })),
};

/* A frame is the class core draws its surface with. A Haze fill is .pr-haze, raised where the
   model says so. */
export const FRAME_CLASS = { none: 'a-model-stage', frost: 'pr-frost', dialog: 'pr-dialog', 'resin-panel': 'pr-resin panel', resin: 'pr-resin', plastic: 'pr-plastic', stone: 'pr-stone' };

/* Where a layered component's parts sit over its scene (layout, the web's own placing). */
export const PLACE = { dialog: { Frame: 'centre' }, 'command-palette': { Frame: 'centre' }, drawer: { Panel: 'end' }, 'context-menu': { Panel: 'menu' } };

/* The button pattern: core's .pr-button and its face span. A variant is a class. */
/* components whose shells are core's buttons, status and controls rather than fields (06 Data display) */
export const SHELL_AS = new Set(['lightbox', 'toolbar', 'resizable', 'pressable', 'focusable', 'badge', 'calendar', 'code', 'marquee', 'image-compare', 'timeline', 'status-badge', 'delta-badge', 'discount-badge']);
export const VARIANT_CLASS = { neutral: '', primary: 'primary', secondary: 'secondary', quiet: 'quiet', danger: 'danger' };

/* A component built on a shared plane (a Plane part of the button pattern, with segments)
   is core's .pr-group: one plane, hairlines between its controls. */
export const PLANE_CLASS = 'pr-group';

/* A family held for display (P-40 A, and focus and signal for the specimens). Rest and
   content draw nothing of their own. */
export const HELD = { rest: null, content: null, convex: 'convex', dipped: 'dipped', focus: 'focus', quiet: 'quiet', held: 'held', signal: 'signal', lift: 'lift', raised: 'raised', selected: 'selected' };

/* Glyphs: core's icons. `sprite` is a symbol in assets/icons.svg; `file` an icon in assets/icons/; a `path` is drawn here, 2pt
   thick at every size (hub.css, .a-model-glyph path). */
export const GLYPHS = {
  /* the baseline's own glyphs, from core's sprite (call 4A, R-65: 1.5x their box, 2px strokes) */
  plus: { sprite: 'plus' }, close: { sprite: 'close' }, copy: { sprite: 'copy' }, check: { sprite: 'check' },
  alert: { sprite: 'alert' }, info: { sprite: 'info' }, chevron: { sprite: 'chevron' }, search: { sprite: 'search' },
  calendar: { sprite: 'calendar' }, minus: { sprite: 'minus' }, 'chevron-right': { sprite: 'chevron-right' },
  'chevron-left': { sprite: 'chevron-left' }, upload: { sprite: 'upload' }, eye: { sprite: 'eye' }, 'eye-off': { sprite: 'eye-off' },
  square: { sprite: 'square' }, ring: { sprite: 'ring' }, bars: { sprite: 'bars' },
  home: { sprite: 'home' }, folder: { sprite: 'folder' }, users: { sprite: 'users' }, user: { sprite: 'user' }, pause: { sprite: 'pause' }, play: { sprite: 'play' }, grip: { sprite: 'grip' }, refresh: { sprite: 'refresh' }, settings: { sprite: 'settings' },
  /* drawn by the builder outside its glyph set, so R-65 leaves them as they were: the anchor's arrow, the rating's star */
  heart: { sprite: 'heart' }, 'heart-filled': { sprite: 'heart-filled' }, 'star-filled': { sprite: 'star-filled' },
  external: { path: 'M9 7h8v8M17 7L7 17' },
  star: { path: 'M12 2.8l2.8 5.8 6.4.9-4.6 4.5 1.1 6.4L12 17.4l-5.7 3 1.1-6.4-4.6-4.5 6.4-.9z', fill: true } };

/* The baseline's stand-in content for each component: words and glyphs by part and state. */
const ROWS = [["Summary", "Ana", "Live"], ["Plan", "Rui", "Draft"], ["Budget", "Joana", "Live"]];
export const CONTENT = {
  /* commerce (09 Media and commerce, the Commerce page): the words the baseline draws */
  price: { Price: '€38.40', 'Was price': '€48.00', 'Column price': ['€38.40', '€124.00', '€9.90'] },
  'price-range': { 'Price range': '€24.00 – €48.00' },
  'discount-badge': { 'Badge count': '−20%' },
  'quantity-stepper': { Quantity: '2', name: 'Quantity' },
  'variant-selector': { Option: ['S', 'M', 'L', 'XL'], name: 'Size and colour' },
  'stock-indicator': { Price: '€38.40', Stock: { 'in-stock': 'In stock', low: 'Only 3 left', 'out-of-stock': 'Out of stock', backorder: 'Ships in 3 weeks' } },
  'product-card': { 'Product name': 'Linen overshirt', Price: { unavailable: 'Sold out', '*': '€38.40' }, name: 'Linen overshirt' },
  'product-gallery': { name: 'Product images' },
  // blocks (10 Blocks and screens, the Blocks page)
  'dashboard-shell': { Destination: [{ Label: 'Home' }, { Label: 'Files' }, { Label: 'Team' }], 'App bar title': 'Reports', 'Content title': 'Q4 report', 'Content body': 'On the Plastic', 'Resin action': 'New report', 'Bottom bar Tab': ['Home', 'Search', 'Library'], name: 'Dashboard' },
  'metrics-row': { Tile: { empty: [{ 'Tile label': 'Revenue', 'Tile value': '—' }, { 'Tile label': 'Orders', 'Tile value': '—' }, { 'Tile label': 'Returns', 'Tile value': '—' }], '*': [{ 'Tile label': 'Revenue', 'Tile value': '€48.2k' }, { 'Tile label': 'Orders', 'Tile value': '1,204' }, { 'Tile label': 'Returns', 'Tile value': '2.1%' }] }, name: 'Metrics' },
  'analytics-panel': { 'Chart title': { loading: 'Revenue', '*': 'Sessions' }, 'Grid row': ['6k', '4k', '2k', '0'], Month: ['Jan', 'Feb', 'Mar', 'Apr', 'May'], 'Empty title': 'No data for this range', 'Empty body': 'Pick another period', 'Error title': 'Couldn’t load sessions', Retry: 'Try again', name: 'Sessions' },
  'data-table-block': { Filter: 'Filter', Columns: 'Columns', New: 'New', 'Bulk action': 'Archiving', 'Selection count': '2 selected', Header: ['Report', 'Owner', 'Status'], Row: [['Summary', 'Ana', 'Live'], ['Plan', 'Rui', 'Draft'], ['Budget', 'Joana', 'Live']], 'Empty title': 'No reports yet', 'Empty body': 'New reports appear here.', 'Error message': 'Couldn’t load reports', name: 'Reports' },
  'crud-form-block': { 'Block title': 'Edit customer', Field: [{ 'Field label': 'Email', Value: 'ana@meridian.co' }, { 'Field label': 'Email', Value: 'ana@meridian.co' }], Cancel: 'Cancel', Save: { submitting: 'Saving', '*': 'Save' }, Saved: 'Saved', Text: 'Check this field', name: 'Edit customer' },
  'settings-block': { 'Block title': 'Notifications', Group: [{ Setting: 'Email updates' }, { Setting: 'Weekly digest' }], Status: { dirty: 'Unsaved changes', '*': 'Saved' }, Save: { saving: 'Saving', '*': 'Save' }, name: 'Notifications' },
  'auth-block': { 'Card title': 'Sign in', Field: [{ 'Field label': 'Email', Value: 'ana@meridian.co' }, { 'Field label': 'Password', Value: 'Password' }], Submit: { submitting: 'Signing in', '*': 'Sign in' }, Text: 'Check this field', name: 'Sign in' },
  'profile-block': { Name: 'Ana Reis', Role: 'Design lead · Lisbon', Field: [{ 'Field label': 'Email', Value: 'name@company.com' }], Edit: 'Edit', Save: { saving: 'Saving', '*': 'Save' }, name: 'Profile' },
  'activity-feed': { 'Block title': 'Activity', Live: 'Live', Row: [{ Initials: 'LP', 'Row text': 'Luis published Q4 report', 'Row time': '2m' }, { Initials: 'MC', 'Row text': 'Mia commented on Pricing', 'Row time': '1h' }, { Initials: 'AR', 'Row text': 'Ana shared Roadmap', 'Row time': '3h' }], 'Empty title': 'Nothing yet', 'Empty body': 'Activity shows here as your team works', name: 'Activity' },
  'notification-centre': { 'Block title': 'Notifications', Action: 'Mark all read', Row: [{ Initials: 'LP', 'Row text': 'Luis published Q4 report', 'Row time': '2m' }, { Initials: 'MC', 'Row text': 'Mia commented on Pricing', 'Row time': '1h' }, { Initials: 'AR', 'Row text': 'Ana shared Roadmap', 'Row time': '3h' }], 'Empty title': 'You’re all caught up', name: 'Notifications' },
  'player-shell': { 'Big play': 'play', Play: { playing: 'pause', '*': 'play' }, 'Time readout': { idle: '0:00 / 3:24', '*': '1:18 / 3:24' }, Captions: 'CC', Settings: 'settings', Title: 'Launch film', Meta: 'Meridian · 3:24', name: 'Launch film' },
  'playlist-block': { 'Block title': 'Up next', Row: [{ 'Row title': 'Field notes, ep. 12', 'Row meta': { playing: 'Playing', '*': '24:10' } }, { 'Row title': 'Field notes, ep. 13', 'Row meta': '24:10' }, { 'Row title': 'Field notes, ep. 14', 'Row meta': '24:10' }], name: 'Up next' },
  'storefront-block': { Count: { empty: 'No products match', '*': '24 products' }, Status: 'Filtering…', 'Product name': 'Linen overshirt', Price: '€38.40', Title: 'No results', Body: 'Try a different search.', Action: 'Clear search', name: 'Storefront' },
  'product-detail-block': { 'Product name': 'Linen overshirt', 'Price amount': '€38.40', 'Was price': '€48.00', 'Column price': ['€38.40', '€124.00', '€9.90'], Add: { unavailable: 'Sold out', adding: 'Adding', '*': 'Add to basket' }, name: 'Linen overshirt' },
  'checkout-block': { 'Block title': 'Delivery address', Field: { error: [{ 'Field label': 'Street', Value: '12 Rua Augusta' }, { 'Field label': 'Postcode', Value: '11OO' }], '*': [{ 'Field label': 'Street', Value: '12 Rua Augusta' }, { 'Field label': 'Postcode', Value: '1100-048' }] }, Submit: { submitting: 'Saving', '*': 'Save address' }, Text: 'Use the form 1234-567', name: 'Delivery address' },
  'cart-drawer': { 'Drawer title': 'Basket', Item: 'Overshirt', Price: '€38.40', Checkout: 'Checkout', Empty: 'Your basket is empty', name: 'Basket' },
  'pricing-block': { Plan: 'Starter', 'Plan price': '€9 / mo', 'Choose 1': 'Choose', 'Plan 2 name': 'Team', 'Plan 2 price': '€29 / mo', 'Choose 2': 'Choose', name: 'Pricing' },
  'onboarding-block': { 'Panel title': { complete: 'You’re set up', skipped: 'Set up later', '*': 'Set up your workspace' }, Step: [{ 'Step label': 'Profile' }, { 'Step label': 'Team', Number: '2' }, { 'Step label': 'Invite', Number: '3' }], Next: { complete: 'Done', '*': 'Next' }, name: 'Onboarding' },
  'search-block': { Query: { loading: 'rep', empty: 'zzz', '*': 'Search or jump to…' }, 'Held note': 'Loading…', Group: 'Reports', Result: ['Quarterly report', 'Reports by region'], Empty: 'No results for “zzz”', 'Keyboard hints': '↵ open     esc close', name: 'Search' },
  'editor-block': { Bold: 'B', Italic: 'I', Link: 'Link', Status: { dirty: 'Unsaved', saving: 'Saving', '*': 'Saved' }, Text: 'Q4 went better than planned. Revenue grew across every region, led by the Nordics.', name: 'Editor' },
  // screens (10 Blocks and screens, the Screens page)
  screen: { 'Screen title': 'Reports', 'Content title': 'Quarterly report', 'Content body': 'Revenue grew across every region.', Error: 'Couldn’t load reports', Retry: 'Try again', name: 'Reports' },
  'page-header': { 'Page title': 'Reports', 'Action 1': 'New', 'Action 2': 'Share', name: 'Reports' },
  'view-stack': { 'Screen title': { pushing: 'Q4 report', '*': 'Reports' }, Back: 'chevron-left', 'View title': { pushing: 'Q4 report, the pushed view', '*': 'Reports, the view below' }, name: 'Reports' },
  'master-detail': { Row: [{ 'Row label': 'Inbox' }, { 'Row label': 'Drafts' }, { 'Row label': 'Sent' }], 'Detail title': { 'empty-selection': 'No selection', '*': 'Inbox' }, 'Detail body': { 'empty-selection': 'Pick a mailbox', '*': '12 unread' }, name: 'Mail' },
  'split-view': { 'Pane title 1': 'Files', 'Pane title 2': 'Q4 report', name: 'Files and report' },
  'command-bar': { Bold: 'Bold', Italic: 'Italic', Link: 'Link', Overflow: '+1', name: 'Formatting' },
  'status-bar': { Status: { busy: 'Syncing 3 files', error: 'Sync failed · Retry', '*': 'All changes saved' }, Position: 'Ln 12, Col 4', name: 'Status' },
  workspace: { 'Sidebar label': 'Layers', 'Inspector label': 'Inspector', 'Document title': { 'focus-mode': 'Launch plan', '*': 'Plan' }, name: 'Workspace' },
  'focus-mode': { 'Screen title': 'Launch plan', 'Document title': 'Launch plan', 'Focus toggle': 'square', name: 'Focus mode' },
  'empty-screen': { Title: 'No projects yet', Body: 'Create one to get started.', Action: 'New project', name: 'Projects' },
  'error-screen': { Title: 'Payment failed', Body: 'Nothing was charged.', Action: 'Try again', name: 'Payment' },
  'loading-screen': { name: 'Loading' },
  'offline-screen': { Title: 'Couldn’t load', Body: 'Check your connection.', Action: 'Try again', name: 'Offline' },
  'not-found-screen': { Title: 'Page not found', Body: 'It may have moved.', Action: 'Go home', name: 'Not found' },
  'permission-screen': { Title: 'No access', Body: 'Ask an owner for access.', Action: 'Request access', name: 'Permission' },
  'cart-item': { 'Item name': 'Linen overshirt', 'Item detail': { removed: 'Removed · Undo', '*': 'Size M · Qty 2' }, 'Line total': '€76.80', name: 'Linen overshirt' },
  'cart-summary': { Subtotal: 'Subtotal', 'Subtotal value': '€76.80', Delivery: 'Delivery', 'Delivery value': '€4.00', Total: 'Total', 'Total value': '€80.80', Checkout: { updating: 'Updating', '*': 'Checkout' }, 'Empty title': 'Your basket is empty', 'Empty body': 'Saved items wait in your wishlist' },
  'coupon-input': { Label: 'Discount code', Value: { applying: 'SPRING20', applied: 'SPRING20', invalid: 'SPRING20', '*': 'Enter a code' }, Apply: 'Apply', Text: { applied: '20% off applied', '*': 'This code has expired' } },
  'checkout-steps': { Step: [{ 'Step label': 'Basket' }, { 'Step label': 'Delivery' }, { 'Step label': 'Payment' }], name: 'Checkout' },
  'payment-method': { Option: [{ 'Option title': 'Card', 'Option detail': 'Ending 4242' }, { 'Option title': 'Bank transfer', 'Option detail': 'Two working days' }], Text: 'Check the card number', name: 'Payment' },
  'shipping-selector': { Option: [{ 'Option title': 'Standard', 'Option detail': '3–5 working days', 'Option price': '€4.00' }, { 'Option title': 'Express', 'Option detail': 'Next working day', 'Option price': '€12.00' }], name: 'Delivery' },
  'address-form': { Field: { invalid: [{ Label: 'Street', Value: '12 Rua Augusta' }, { Label: 'Postcode', Value: '11OO', Text: 'Use the form 1234-567' }], '*': [{ Label: 'Street', Value: '12 Rua Augusta' }, { Label: 'Postcode', Value: '1100-048' }] }, Submit: { submitting: 'Saving', '*': 'Save address' } },
  'order-summary': { 'Order title': 'Order 10482', Status: { pending: 'Pending', shipped: 'Shipped', cancelled: 'Cancelled', '*': 'Paid' }, 'Item count': '2 items', 'Item total': '€76.80', Total: 'Total', 'Total value': '€80.80' },
  'delivery-estimate': { Estimate: { loading: 'Checking delivery…', unavailable: 'Does not deliver to 1100', '*': 'Arrives Tue 9 Dec' } },
  'wishlist-button': { 'Wishlist icon': { saved: 'heart-filled', '*': 'heart' }, 'Wishlist name': 'Save for later' },
  review: { 'Review title': 'Wears well', 'Review body': { expanded: 'Soft, holds its shape after washing, and the sleeves are long enough. Runs a little large; I took a size down.', '*': 'Soft, holds its shape after washing, and the sleeves…' }, Author: 'Mia C. · 2 Dec', Expand: 'Read more' },
  'rating-summary': { Average: '4.6', Count: '128 reviews', Row: [{ Stars: '5', Share: '72%' }, { Stars: '4', Share: '18%' }, { Stars: '3', Share: '6%' }, { Stars: '2', Share: '2%' }, { Stars: '1', Share: '2%' }], 'Empty title': 'No reviews yet', 'Empty body': 'Be the first to review it' },
  'filter-panel': { 'Size Group title': 'Size', 'Colour Group title': 'Colour', 'Chip S Label': 'S', 'Chip M Label': 'M', 'Chip L Label': 'L', 'Chip Navy Label': 'Navy', 'Chip Sand Label': 'Sand', 'Applied note': '2 filters applied · Clear' },
  'sort-select': { Value: 'Sort: Popular', Option: [{ Text: 'Popular' }, { Text: 'Price: low first' }, { Text: 'Newest' }], name: 'Sort' },
  'compare-table': { Corner: '', Header: ['Overshirt', 'Field shirt'], 'Row 1 Row label': 'Fabric', 'Row 1 Cell': ['Linen', 'Linen'], 'Row 2 Row label': 'Fit', 'Row 2 Cell 1': 'Relaxed', 'Row 2 Cell 2': 'Slim', 'Row 3 Row label': 'Price', 'Row 3 Cell': ['€38.40', '€44.00'], name: 'Compare' },
  'recently-viewed': { Card: [{ 'Product name': 'Overshirt', Price: '€38.40' }, { 'Product name': 'Tote bag', Price: '€44.00' }], Empty: 'Items you view appear here', name: 'Recently viewed' },
  /* media (09 Media and commerce, the Media page): the words and glyphs the baseline draws */
  'video-player': { 'Big play icon': 'play', 'Big play name': 'Play', 'Play icon': { playing: 'pause', 'captions-on': 'pause', 'settings-open': 'pause', ended: 'refresh', '*': 'play' }, 'Play name': 'Play', Captions: 'CC', 'Settings icon': 'settings', 'Settings name': 'Settings', 'Time readout': { idle: '0:00 / 3:24', '*': '1:18 / 3:24' }, Caption: 'We shipped it on Friday.', Row: ['Quality', 'Speed', 'Captions'], name: 'Launch film' },
  'audio-player': { 'Track title': 'Field notes, ep. 12', 'Track artist': 'Meridian Radio', 'Play icon': { playing: 'pause', 'settings-open': 'pause', ended: 'refresh', '*': 'play' }, 'Play name': 'Play', 'Settings icon': 'settings', 'Settings name': 'Settings', 'Time readout': { idle: '0:00 / 3:24', '*': '1:18 / 3:24' }, Row: ['Speed 1×', 'Sleep timer'], name: 'Field notes' },
  'media-controls': { 'Play icon': { playing: 'pause', '*': 'play' }, 'Play name': 'Play', 'Time readout': { idle: '0:00 / 3:24', '*': '1:18 / 3:24' }, name: 'Playback' },
  gallery: { Counter: '3 of 6', name: 'Gallery' },
  lightbox: { name: 'Lightbox' },
  /* utility (07 Layout and utility, the Utility page): the words the baseline draws */
  'visually-hidden': { 'Spoken name': '“Close dialog”', 'Shown label': 'Close dialog', 'Control icon': 'close', 'Control name': 'Close dialog' },
  'skip-link': { 'Skip link label': 'Skip to content' },
  'focus-trap': { 'Inside 1': 'Cancel', 'Inside 2': 'Save', name: 'Dialog' },
  transition: { 'Subject label': 'Saved' },
  'animate-on-scroll': { 'Subject label': 'Case study' },
  'direction-provider': { Message: { rtl: 'مرحبًا بك', '*': 'Welcome' } },
  'theme-provider': { Light: { '*': { 'Sample label': 'Light' } }, Dark: { '*': { 'Sample label': 'Dark' } } },
  'reduced-effects': { 'Panel text': 'Quarterly report' },
  watermark: { 'Document title': 'Budget 2027', Watermark: 'DRAFT' },
  'click-away': { Trigger: 'Sort', Row: ['Newest', 'Oldest'] },
  'no-ssr': { 'Widget label': 'Live chart' },
  'global-styles': { Property: ['--pr-radius: 28px', '--pr-space: 4px rhythm', '--pr-leading: 1.6'] },
  terminal: { 'Terminal line': ['$ pnpm build', '✓ built in 2.1s', '$ ▍'] },
  'border-beam': { 'Card label': 'New: palettes' },
  pressable: { 'Tile label': 'Open report' },
  focusable: { 'Tile label': 'Ana Silva' },
  'drag-handle': { Row: [{ 'Row label': 'Draft the brief' }, { 'Row label': 'Review the copy' }] },
  'drop-indicator': { 'First row Row label': 'Draft the brief', 'Second row Row label': 'Review the copy' },
  virtualizer: { Row: { scrolling: ['Order 121', 'Order 122', 'Order 123'], '*': ['Order 1', 'Order 2', 'Order 3'] }, 'Fourth row': { scrolling: 'Order 124', '*': 'Order 4' } },
  toolbar: { Tool: [{ Label: 'Bold' }, { Label: 'Italic' }, { Label: 'Link' }], name: 'Formatting' },
  /* data display (06 Data display and typography): the words the baseline draws */
  card: { 'Card title': 'Quarterly report', 'Card body': 'Revenue grew across every region.', 'Card action': { default: 'Read more', '*': 'Open report' } },
  table: { Header: ['Report', 'Owner', 'Status'], Row: ROWS, 'Empty title': 'No reports yet', 'Empty body': 'New reports appear here.', name: 'Reports' },
  'data-table': { Header: ['Report', 'Owner', 'Status'], Row: { filtered: [ROWS[0], ROWS[2]], '*': ROWS }, 'Empty title': 'No reports yet', 'Empty body': 'New reports appear here.', 'Error message': 'Couldn’t load reports', name: 'Reports' },
  'resizable-table': { Header: ['Report', 'Owner', 'Status'], Row: ROWS, name: 'Reports' },
  list: { Row: [{ Monogram: 'AS', 'Row label': 'Ana Silva' }, { Monogram: 'RC', 'Row label': 'Rui Costa' }, { Monogram: 'JR', 'Row label': 'Joana Reis' }], 'Empty title': 'No people yet', 'Empty body': 'Invite someone to start.', name: 'People' },
  'description-list': { Pair: { empty: [{ Term: 'Owner', Value: '—' }, { Term: 'Due', Value: '—' }, { Term: 'Status', Value: '—' }], '*': [{ Term: 'Owner', Value: 'Ana Silva' }, { Term: 'Due', Value: '12 Dec' }, { Term: 'Status', Value: 'In review' }] } },
  avatar: { Monogram: 'AS', Size: [{ Monogram: 'AS' }, { Monogram: 'AS' }], Name: 'Ana Silva', Role: { error: 'Photo didn’t load: initials shown', '*': 'Design lead' }, name: 'Ana Silva' },
  'avatar-group': { 'Overflow count': '+5', name: 'Team' },
  badge: { 'Host label': 'Inbox', 'Badge count': { zero: '0', overflow: '99+', '*': '3' } },
  'status-badge': { 'Status word': { success: 'Live', attention: 'Review', danger: 'Failed', info: 'New', neutral: 'Draft' }, Symbol: { success: 'check', attention: 'alert', danger: 'close', info: 'info', neutral: 'minus' } },
  indicator: { 'Host label': 'Messages', Value: 'ana@meridian.co' },
  image: { 'Fallback text': 'Image unavailable', name: 'Lisbon at dusk' },
  timeline: { Event: { error: [{ Event: 'Brief approved', When: '2 Dec' }, { Event: 'Design review', When: 'Blocked: assets missing' }, { Event: 'Launch', When: '12 Dec' }], '*': [{ Event: 'Brief approved', When: '2 Dec' }, { Event: 'Design review', When: '6 Dec' }, { Event: 'Launch', When: '12 Dec' }] } },
  accordion: { Item: [{ Header: 'Shipping', Panel: 'Orders ship within two working days, tracked to your door.' }, { Header: 'Returns' }] },
  collapse: { Trigger: { collapsed: 'Show details', '*': 'Hide details' }, Content: ['Delivered on 12 December.', 'Signed for by reception.'] },
  spoiler: { Line: ['The launch moved to Friday so the', 'copy can be checked once more and', 'the assets exported at every size.'], 'Fourth line': 'Ana signs it off on Thursday.', Toggle: { expanded: 'Show less', '*': 'Show more' } },
  carousel: { 'Slide title': { 'at-end': 'Nova', '*': 'Atlas launch' }, 'Next slide title': 'Orbit', 'Slide body': { 'at-start': 'Slide 1 of 3', 'at-end': 'Slide 3 of 3', '*': 'One slide: no controls' }, Previous: 'chevron-left', Next: 'chevron-right', 'Previous name': 'Previous slide', 'Next name': 'Next slide' },
  statistic: { Label: 'Revenue', Figure: '€48.2k', 'Note line': 'This quarter', Change: { negative: '−8% this quarter', '*': '+12% this quarter' } },
  code: { 'Leading prose': 'Run', 'Code text': 'pnpm build', 'Trailing prose': 'to ship it.', 'Code line': ['import { Button }', '  from "@prismata/react";', '<Button>Ship</Button>'] },
  kbd: { 'Leading prose': 'Press', Key: [{ Key: '⌘' }, { Key: 'K' }], 'Trailing prose': 'to search' },
  'authored-bubble': { Message: 'See you at 3?', 'Own bubble Message': 'On my way now', 'Second bubble Message': 'Room 2, by the lift', Delivery: { failed: 'Not sent · Tap to retry', '*': 'Sending…' } },
  caption: { Caption: { overlaid: 'Lisbon at dusk', '*': 'Lisbon at dusk, from the Graça viewpoint' }, name: 'Lisbon at dusk' },
  calendar: { Month: 'December 2026', Weekday: ['M', 'T', 'W', 'T', 'F', 'S', 'S'], Day: ['7', '8', '9', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20'], name: 'December 2026' },
  'data-view': { Item: [{ 'Item title': 'Atlas', 'Item body': 'Updated today' }, { 'Item title': 'Orbit', 'Item body': 'Updated today' }, { 'Item title': 'Nova', 'Item body': 'Updated today' }, { 'Item title': 'Pulse', 'Item body': 'Updated today' }], 'Empty title': 'Nothing to show', 'Empty body': 'Try another filter' },
  'image-list': { Tile: [{ 'Image caption': 'Lisbon' }, { 'Image caption': 'Porto' }] },
  'organization-chart': { Root: { collapsed: { 'Node name': 'Ana · +2' }, '*': { 'Node name': 'Ana' } }, Branch: [{ 'Node name': 'Rui' }, { 'Node name': 'Joana' }] },
  'rolling-number': { Figure: { changing: '1,285', '*': '1,284' }, Label: 'Orders today' },
  'image-compare': { 'Before label': 'Before', 'After label': 'After', name: 'Compare' },
  marquee: { Item: ['Atlas', 'Orbit', 'Nova', 'Pulse', 'Vega'], Play: 'play', 'Play name': 'Play' },
  'overlay-badge': { Monogram: 'AS', Name: 'Ana Silva' },
  'navigation-tree': { Node: [{ Label: 'Docs' }, { Label: 'Guides' }, { Label: 'API' }, { Label: 'Blog' }], name: 'Docs' },
  'stat-card': { Label: 'Active users', Figure: { empty: '—', '*': '2,418' }, 'Note line': { empty: 'No data yet', '*': '+4.2% on last week' } },
  'kpi-tile': { Label: 'Conversion', Figure: '3.8%', Target: 'Target 3.5%' },
  'trend-indicator': { Figure: '€48.2k', Change: { up: '+12%', down: '−8%', flat: '0%' }, Trend: { flat: 'minus', '*': 'upload' } },
  'delta-badge': { Delta: { positive: '+4.2%', negative: '−3.1%', neutral: '0.0%' }, Trend: { neutral: 'minus', '*': 'upload' } },
  /* typography (06 Data display and typography): the words the baseline draws */
  title: { Title: 'Quarterly report' },
  text: { 'First line': { truncated: 'Revenue grew across every region, led…', '*': 'Revenue grew across every region,' }, 'Second line': { clamped: 'led by the new Lisbon studio, which…', '*': 'led by the new Lisbon studio.' } },
  blockquote: { Quote: ['“Ship it when the copy', 'reads well out loud.”'], Cite: '— Ana Silva, design lead' },
  mark: { 'Leading text': 'Ship the', 'Marked run': 'release notes', 'Trailing text': 'today.' },
  prose: { Heading: 'Release notes', Paragraph: ['This release brings the new card and', 'table materials to every palette.'], Item: ['Cards keep their Haze in a frame', 'Tables gain a header band'] },
  highlight: { 'Leading text': 'Quarterly', 'Matched run': 'report', 'Trailing text': 'for Q3' },
  'number-formatter': { Figure: '€1,284,500.00' },
  display: { Statement: 'Ship it Friday' },
  heading: { 'First-level heading': 'Heading 1', 'Second-level heading': 'Heading 2', 'Third-level heading': 'Heading 3' },
  lead: { Lead: ['Prismata gives every surface a material', 'and every state a family.'] },
  'prose-list': { Item: ['Draft the brief', 'Review the copy', 'Export assets'], name: 'Checklist' },
  'code-block': { 'Code line': ['pnpm add', '  @prismata/core', 'pnpm build'], Copy: { copied: 'Copied', '*': 'Copy' }, 'Copy icon': { copied: 'check', '*': 'copy' } },
  truncate: { Line: { expanded: ['The launch moved to Friday so the copy', 'can be checked once more, and the'], '*': ['The launch moved to Friday so the copy', 'can be checked once more, and…'] }, 'Third line': 'assets exported at every size we ship.', Toggle: { expanded: 'Show less', '*': 'Show more' } },
  cite: { Quote: '“Reads well out loud.”', Cite: '— Ana Silva, Design notes' },
  abbreviation: { 'Leading text': 'Targets meet', Abbreviation: 'WCAG', 'Trailing text': '2.2 at 44pt.', Expansion: 'Web Content Accessibility Guidelines' },
  'text-balance': { Line: ['Every surface gets', 'its own material'] },
  'gradient-text': { 'Glyph mask': 'Prismata' },
  /* layout (07 Layout and utility): the words the baseline draws */
  'app-shell': { 'Sidebar Destination': ['Home', 'Files', 'Team'], 'Dock Destination': ['Home', 'Search', 'Library'], Title: 'Reports', 'Content title': 'Q4 report', 'Content body': 'On the Plastic', name: 'App' },
  container: { 'Content title': 'A readable width', 'Content body': 'Centred, at most 240 here, 24 in', name: 'Container' },
  grid: { Cell: ['2 of 3', '1 of 3', '1 of 3', '2 of 3'], name: 'Grid' },
  'simple-grid': { Item: ['Item 1', 'Item 2', 'Item 3', 'Item 4', 'Item 5'], name: 'Simple grid' },
  stack: { Item: ['Title', 'Body', 'Actions'], name: 'Stack' },
  group: { 'Control 1': 'Edit', 'Control 2': 'Share', 'Control 3': 'Publish', name: 'Actions' },
  divider: { Above: 'Sign in with email', Below: 'Continue with a passkey', 'Divider label': 'or', 'Leading item': 'Edit', 'Trailing item': 'Share' },
  'aspect-ratio': { Ratio: '16 : 9', name: 'Aspect ratio' },
  'scroll-area': { Row: { 'at-start': ['Report 1', 'Report 2', 'Report 3', 'Report 4'], scrolling: ['Report 4', 'Report 5', 'Report 6', 'Report 7'], 'at-end': ['Report 7', 'Report 8', 'Report 9', 'Report 10'] }, name: 'Reports' },
  center: { Control: 'Continue', name: 'Center' },
  space: { 'Above Label': 'Above', 'Below Label': 'Below', 'Dimension value': '24pt', name: 'Space' },
  'app-bar': { Title: 'Reports', 'Line under the bar': 'Revenue grew in every region', name: 'Reports' },
  masonry: { name: 'Masonry' },
  'overflow-list': { 'Item 1': 'Design', 'Item 2': 'Build', 'Item 3': 'Ship', 'Overflow trigger': '+1', 'Overflow label': '+1', Row: 'Ship', name: 'Stages' },
  /* navigation (05 Navigation, overlays and feedback): the words the baseline draws */
  anchor: { Link: 'Release notes', External: 'external', name: 'Release notes' },
  'nav-link': { Label: 'Projects', name: 'Projects' },
  'nav-rail': { Destination: ['Overview', 'Projects', 'Reports', 'Settings'], name: 'Main' },
  dock: { Destination: ['Home', 'Search', 'Library'], name: 'Main' },
  breadcrumbs: { Crumb: ['Home', 'Projects'], 'Collapsed crumb': '…', 'Current page': 'Atlas', name: 'Breadcrumb' },
  tabs: { Tab: ['Day', 'Week', 'Month'], 'Panel text': { selected: 'Week view', '*': 'Day view' }, name: 'Range' },
  pagination: { Previous: 'chevron-left', Next: 'chevron-right', Page: ['1', '2', '3'], Label: '1', 'Page 2': '2', 'Page 3': '3', Ellipsis: '…', name: 'Pages' },
  stepper: { 'Step 1 Step label': 'Details', 'Step 2 Step label': 'Review', 'Step 3 Step label': 'Send', 'Step 2 Number': '2', 'Step 3 Number': '3', name: 'Progress' },
  burger: { Icon: { open: 'close', '*': 'bars' }, name: 'Menu' },
  'command-palette': { Query: { searching: 'rep', loading: 'rep', empty: 'zzz', '*': 'Search or jump to…' }, 'Group heading': 'Reports', 'Result 1': 'Quarterly report', 'Result 2': 'Reports by region', 'Held note': { loading: 'Loading…', '*': 'Searching…' }, Empty: 'No results for “zzz”', 'Shortcut hint': '↵ open     esc close', name: 'Search' },
  'tree-view': { 'Parent row': 'Reports', 'First child': { loading: 'Loading…', '*': 'Q3 summary' }, 'Second child': 'Q4 plan', 'Sibling row': 'Settings', name: 'Files' },
  affix: { 'Affix label': 'Filters:  All · Open · Done', name: 'Filters' },
  'bottom-navigation': { Destination: ['Home', 'Search', 'Profile'], name: 'Main' },
  'navigation-menu': { Item: ['Products', 'Docs', 'Pricing'], 'Link 1 Title': 'Analytics', 'Link 1 Note': 'See what moved', 'Link 2 Title': 'Automation', 'Link 2 Note': 'Rules that run', name: 'Main' },
  'table-of-contents': { Entry: ['Overview', 'Install', 'With npm', 'Usage'], name: 'On this page' },
  menubar: { Item: ['File', 'Edit', 'View'], 'Row 1': 'Undo', 'Row 2': 'Redo', 'Row 3': 'Find…', name: 'Menu bar' },
  submenu: { 'First row': 'Rename', 'Open row': 'Move to', 'Last row': 'Archive', 'Row 1': 'Drafts', 'Row 2': 'Shared', name: 'Actions' },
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
  // feedback: the builder's words (build.js, the feedback drawers)
  alert: { Title: { success: 'Changes saved', attention: 'Storage almost full', danger: 'Couldn’t save', '*': 'New version ready' }, Body: { success: 'Your edits are live.', attention: '2 GB of 20 GB left.', danger: 'Check your connection.', '*': 'Restart to update.' }, Dismiss: 'close', 'Dismiss name': 'Dismiss this alert', name: 'Alert' },
  toast: { Message: 'Report published', Action: 'Undo', Dismiss: 'close', 'Dismiss name': 'Dismiss this message', name: 'Message' },
  notification: { Title: 'Ada commented', Body: '“Looks good to ship.”', Timestamp: '2 min ago', Dismiss: 'close', 'Dismiss name': 'Dismiss this notification', name: 'Notification' },
  progress: { Note: { determinate: '62%', indeterminate: 'Working…', complete: 'Done', error: 'Couldn’t finish', paused: 'Paused at 62%' }, name: 'Upload progress' },
  'ring-progress': { Reading: '62%', name: 'Upload progress' },
  'semi-circle-progress': { Reading: '62%', name: 'Upload progress' },
  loader: { name: 'Loading' },
  skeleton: { 'Arrived content': 'Quarterly report', name: 'Loading the report' },
  'loading-overlay': { Text: 'Refreshing', name: 'Refreshing' },
  'empty-state': { Title: { empty: 'No projects yet', 'no-results': 'No results', error: 'Couldn’t load', unauthorised: 'No access' }, Body: { empty: 'Create one to get started.', 'no-results': 'Try a different search.', error: 'Check your connection.', unauthorised: 'Ask an owner for access.' }, Action: { empty: 'New project', 'no-results': 'Clear search', error: 'Try again', unauthorised: 'Request access' }, name: 'Nothing to show' },
  result: { Title: { success: 'Payment sent', error: 'Payment failed', warning: 'Check your details', info: 'Update ready', 'not-found': 'Page not found', unauthorised: 'No access' }, Body: { success: 'A receipt is on its way.', error: 'Nothing was charged.', warning: 'Some fields need a look.', info: 'Restart to finish.', 'not-found': 'It may have moved.', unauthorised: 'Ask an owner for access.' }, Action: { success: 'Done', error: 'Try again', warning: 'Review', info: 'Restart', 'not-found': 'Go home', unauthorised: 'Request access' }, name: 'Result' },
  popconfirm: { Trigger: 'Delete', Text: 'Delete this file?', Cancel: 'Cancel', Confirm: 'Delete', name: 'Delete this file?' },
  tour: { Target: 'Publish', Count: 'Step 2 of 4', Title: 'Publish here', Next: 'Next', name: 'Step 2 of 4' },
  'meter-group': { Legend: 'Docs 45% · Media 30% · Other 15%', name: 'Storage: Docs 45%, Media 30%, Other 15%' },
  banner: { Message: 'Maintenance at 22:00', Dismiss: 'close', 'Dismiss name': 'Dismiss this banner', name: 'Banner' },
  // inputs: the builder's words (build.js FIELDS and the input drawers)
  ...FIELD_WORDS(),
  'pin-input': { Label: 'Code', Digit: ['4', '7', '1', '9'], 'Helper Text': 'Check this field', name: 'Code' },
  'rich-text-surface': { Selected: 'on Friday', Label: 'Description', 'Tool B': 'B', 'Tool I': 'I', 'Tool U': 'U', 'Tool “': '“', 'Tool ⋯': '⋯', Bold: 'B', Italic: 'I', Link: 'Link', Value: 'Ships on Friday after the copy review.', name: 'Description' },
  transfer: { Item: { filtering: ['Ana'], '*': ['Ana', 'Luis', 'Zoe'] }, 'Target Item': 'Mia', Empty: 'Empty', name: 'Transfer', Move: 'chevron-right' },
  checkbox: { Text: 'Email me updates', 'Helper Text': 'Check this field', name: 'Email me updates' },
  radio: { Text: 'Weekly', 'Helper Text': 'Check this field', name: 'Weekly' },
  'checkbox-group': { Label: 'Notify me by', Option: ['Email', 'Text', 'Post'], 'Helper Text': 'Choose one', name: 'Notify me by' },
  'radio-group': { Label: 'Notify me by', Option: ['Email', 'Text', 'Post'], 'Helper Text': 'Choose one', name: 'Notify me by' },
  switch: { Text: 'Wi-Fi', name: 'Wi-Fi' },
  'segmented-control': { Segment: ['Day', 'Week', 'Month'], name: 'Range' },
  chip: { Text: 'Design', name: 'Design' },
  rating: { name: 'Rating' },
  'color-swatch': { name: 'Violet, 70%' },
  'color-swatch-picker': { name: 'Accent colour' },
  'date-picker': { Head: 'December 2026', Cell: ['11', '12', '13', '14'], name: 'December 2026' },
  'date-range-picker': { Head: 'December 2026', Cell: ['11', '12', '13', '14'], name: 'December 2026' },
  'month-picker': { Head: '2026', Cell: ['Oct', 'Nov', 'Dec', 'Jan'], name: '2026' },
  'year-picker': { Head: '2025–2028', Cell: ['2025', '2026', '2027', '2028'], name: 'Years' },
  'digital-clock': { Head: 'Time', Cell: ['09:00', '09:30', '10:00', '10:30'], name: 'Time' },
  slider: { Label: 'Volume', Reading: '60', name: 'Volume' },
  'range-slider': { Label: 'Volume', Reading: { collapsed: '50–50', '*': '30–75' }, name: 'Volume' },
  'color-slider': { Label: 'Hue', Reading: '216°', name: 'Hue' },
  'angle-slider': { Reading: '45°', name: 'Angle' },
  knob: { name: 'Level' }, 'color-area': { name: 'Saturation and brightness' }, 'color-wheel': { name: 'Hue' },
  'file-input': { 'Choose icon': 'upload', Choose: 'Choose file', Name: { error: 'Couldn’t upload', uploading: 'report.pdf · 40%', '*': 'report.pdf' }, Empty: 'No file chosen', name: 'Choose file' },
  upload: { 'Choose icon': 'upload', Choose: 'Upload files', Name: { succeeded: 'Uploaded', failed: 'Upload failed', uploading: 'report.pdf · 40%', '*': 'report.pdf' }, Empty: 'No file chosen', name: 'Upload files' },
  dropzone: { Message: { accepting: 'Drop to upload', rejecting: 'PDF files only', uploading: 'Uploading 2 files', loading: 'Uploading 2 files', '*': 'Drop files or browse' }, name: 'Upload' },
  'upload-zone': { Message: { 'drag-over': 'Drop to upload', rejected: 'PDF files only', uploading: 'Uploading 2 files', '*': 'Drop files or browse' }, name: 'Upload' },
  'form-field': { Label: { required: 'Company *', '*': 'Company' }, Value: { invalid: 'Meridian', '*': 'Company name' }, Text: { required: 'Required', invalid: 'Already registered', '*': 'As it appears on invoices' }, name: 'Company' },
  fieldset: { Legend: 'Shipping', Value: { invalid: 'Rua Augusta', '*': 'Street' }, Text: 'Add a postcode', name: 'Shipping' },
  'helper-text': { Text: { error: 'Enter a valid email', '*': 'We’ll never share it' }, name: 'Helper text' },
};

/* The fields' words, as the builder's FIELDS table holds them: a label, a value, the
   placeholder shown while the field is empty, the options a list opens with, a tag's words.
   A state the builder treats as empty shows the placeholder. */
function FIELD_WORDS() {
  const F = {
    'text-input': ['Email', 'ana@meridian.co', 'name@company.com'], textarea: ['Notes', 'Ships Friday. Check the copy before it goes.', 'Add a note'],
    'number-input': ['Quantity', '12', '0'], 'password-input': ['Password', '••••••••', 'Password'], 'search-input': ['Search', 'Quarterly', 'Search reports'],
    'mask-input': ['Phone', '+351 912 345 678', '+351 ___ ___ ___'], 'json-input': ['Payload', '{ "id": 42, "ok": true }', '{ }'],
    'color-input': ['Accent', '#6E5BFF', 'Pick a colour', ['#6E5BFF', '#00A3A3', '#F25F5C']], 'date-input': ['Due', '12 Dec 2026', 'DD MMM YYYY', ['11 Dec', '12 Dec', '13 Dec']],
    'time-input': ['Start', '09:30', 'HH:MM'], 'date-time-picker': ['Meeting', '12 Dec, 09:30', 'Pick a time', ['09:00', '09:30', '10:00']],
    select: ['Country', 'Portugal', 'Choose…', ['Norway', 'Portugal', 'Spain']], 'native-select': ['Country', 'Portugal', 'Choose…'],
    combobox: ['Assignee', 'Ana Reis', 'Type a name', ['Ana Reis', 'Luis Prado', 'Mia Chen']], autocomplete: ['City', 'Lisbon', 'Start typing', ['Lisbon', 'Lima', 'Linz']],
    'multi-select': ['Labels', '', 'Choose…', ['Design', 'Web', 'Print']], 'tags-input': ['Tags', '', 'Add a tag'], 'token-field': ['To', '', 'Add people'],
    mentions: ['Comment', 'Thanks @an', 'Write a comment', ['Ana Reis', 'Andre Silva']], cascader: ['Region', 'Portugal / Lisbon', 'Choose…'],
  };
  const TAGS = { 'tags-input': ['urgent', 'q3', 'Print'], 'token-field': ['Ana', 'Luis'], 'multi-select': ['Design', 'Web', 'Print'] };
  const EMPTY = ['idle', 'at-rest', 'empty', 'default', 'disabled', 'focus', 'focus-visible'];
  const VALUE = { 'password-input': { revealed: 'hunter22' }, cascader: { partial: 'Europe / …' }, combobox: { filtering: 'Lu', empty: 'Zed' }, mentions: { filtering: 'Thanks @and', empty: 'Thanks @zz' }, 'tags-input': { duplicate: 'urgent' } };
  const HELD = { loading: 'Searching…' };
  const out = {};
  for (const [id, [label, value, ph, list]] of Object.entries(F)) {
    const v = Object.fromEntries(EMPTY.map((s) => [s, ph]));
    if (id === 'mentions') v.empty = VALUE.mentions.empty;
    Object.assign(v, VALUE[id] || {}, HELD, { '*': value });
    const o = { Label: label, Value: v, name: label, Text: { invalid: 'Check this field', 'read-only': 'Read only', 'at-limit': 'Up to 3', duplicate: 'Already added', '*': 'Check this field' } };
    if (list) o.Option = { '*': list, filtering: id === 'combobox' ? ['Ana Reis', 'Luis Prado'] : ['Andre Silva', 'Andre Silva'], empty: ['No matches'] };
    if (TAGS[id]) o.Tag = TAGS[id];
    if (id === 'cascader') o.Option = { '*': ['Europe', 'Asia', 'Portugal', 'Spain'] };
    if (id === 'search-input') o.Value.filled = value;
    out[id] = o;
  }
  return out;
}

/* Product content, drawn as the baseline's stand-ins. */
export const STAND_IN = {
  scene: { title: 'Quarterly report', body: 'Revenue grew across every region.', action: 'Publish' },
  anchor: { text: 'Meridian Digital' },
};

export function content(id, part, state, index) {
  let v = (CONTENT[id] || {})[part];
  if (v && typeof v === 'object' && !Array.isArray(v)) v = state in v ? v[state] : v['*'];
  if (Array.isArray(v)) return v[index || 0];
  return v;
}

/* A field the builder draws empty in this state shows its placeholder (build.js fieldCell). */
const EMPTY = ['idle', 'at-rest', 'empty', 'default', 'disabled', 'focus', 'focus-visible'];
export const showsPlaceholder = (id, state) => EMPTY.includes(state) && !(id === 'mentions' && state === 'empty') && (CONTENT[id] || {}).Value !== undefined && typeof CONTENT[id].Value === 'object';
