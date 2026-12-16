// Design 5, the Prismata Design System website: three directions at mockup stage.
//
// Builds design/site-directions.sketch beside this plugin. Every value that changes how Prismata
// looks comes from the Sketch baseline's record (record/seed.json), drawn by the baseline
// builder's own recipes, which this file loads rather than copies. Numbers typed here are layout
// (positions, sizes of frames and text blocks) and are commented as such. Display sizes above the
// record's 32pt are a site-level stand-in, listed in design/NOTES.md as a baseline need.
//
// Run:  sketchtool run Site.sketchplugin build --without-activating
// Log:  design/build-log.json (read it after every run; it carries a timestamp).
//
// The baseline is shared with another session: this builder never opens, saves or closes the
// baseline's document, and closes only a document whose path is exactly OUT.

const BASE = `${NSHomeDirectory()}/Development/prismata/core/baseline`
const BASE_BUILDER = `${BASE}/PrismataBaseline.sketchplugin/Contents/Sketch/build.js`

function readFile(p) {
  return String(NSString.stringWithContentsOfFile_encoding_error(p, NSUTF8StringEncoding, null))
}
function writeFile(p, t) {
  NSString.stringWithString(t).writeToFile_atomically_encoding_error(p, true, NSUTF8StringEncoding, null)
}
function designRoot(context) {
  return String(context.scriptPath).replace(/\/Site\.sketchplugin\/.*$/, '')
}
// Loads the baseline builder's recipes (a local file in the owner's Prismata workspace).
function loadBaseline() {
  const src = readFile(BASE_BUILDER)
  // biome-ignore lint/security/noGlobalEval: loads the baseline builder's recipes, a local file
  return eval(
    src +
      '\n;({' +
      ' init: function (seed, grain) { SEED = seed; GRAIN = grain; },' +
      ' log: function () { return LOG; },' +
      ' fontFile: FONT_FILE,' +
      ' buildSwatches: buildSwatches, buildTextStyles: buildTextStyles, buildLayerStyles: buildLayerStyles,' +
      ' text: text, materialPlate: materialPlate, plasticGround: plasticGround, frame: frame, button: button,' +
      ' overlayPlate: overlayPlate, defaultOverlay: defaultOverlay, dialogPlate: dialogPlate, rounded: rounded,' +
      ' col: col, colourRef: colourRef, hexA: hexA, solid: solid, cap: cap, clipGroup: clipGroup' +
      ' })',
  )
}

const sketch = require('sketch')
const { Document, Group, ShapePath, Rectangle } = sketch

let B, SEED, LOG
const MODES = Array.of('light', 'dark')
const W = 1440, H = 900 // layout: the desktop size the site is checked at
const GAP = 200 // layout: space between boards on the page
const FL = () => SEED.spacingProposal.densities.comfortable.floors // the record's spacing floors (R-41)
const T = (m) => `Type/${B.cap(m)}/`
const ink = (p, m, role) => B.col(p, m, role).sketch

// ------------------------------------------------------------ text

function para(parent, str, style, x, y, w, opts) {
  const t = B.text(parent, str, style, new Rectangle(x, y, w, 20), opts)
  t.fixedWidth = true
  t.adjustToFit()
  t.frame = new Rectangle(x, y, w, t.frame.height)
  return t
}
function label(parent, str, style, x, y, opts) {
  const t = B.text(parent, str, style, new Rectangle(x, y, 900, 20), opts)
  t.fixedWidth = false
  t.adjustToFit()
  return t
}
// Display type above the record's 32pt (a baseline need): the record's display style, weight and
// tracking ratio, at a site size. Returns the layer.
function display(parent, str, p, m, x, y, w, size, opts) {
  const D = SEED.typography.scale.find((s) => s.name === 'display')
  const t = B.text(parent, str, `${T(m)}display`, new Rectangle(x, y, w, 20), Object.assign({ name: `Display ${size} (stand-in size)` }, opts || {}))
  t.style.fontSize = size
  t.style.lineHeight = Math.round(size * D.leading)
  t.style.kerning = size * D.tracking
  t.fixedWidth = true
  t.adjustToFit()
  t.frame = new Rectangle(x, y, w, t.frame.height)
  return t
}
function line(parent, p, m, x, y, w, h) {
  return new ShapePath({ name: 'Hairline', parent, frame: new Rectangle(x, y, w, h), style: { fills: Array.of(B.solid(B.colourRef(p, m, 'edge'))), borders: [] } })
}

// ------------------------------------------------------------ shared pieces

const NAV = Array.of('Foundations', 'Components', 'Platforms', 'Get started')
const LIBS = Array.of(
  { name: 'Prismata React', on: 'Web', status: 'Alpha', link: 'Open the React docs' },
  { name: 'Prismata Rust', on: 'Windows and Linux', status: 'In development' },
  { name: 'Prismata SwiftUI', on: 'iOS, macOS, tvOS, visionOS', status: 'Planned' },
  { name: 'Prismata Compose', on: 'Android', status: 'Planned' },
  { name: 'Prismata Native', on: 'React Native', status: 'Planned' },
)

// Stand-in: the site header, a Frost bar (a static frame on Plastic, R-9, R-10).
function header(f, p, m, active, opts) {
  const o = opts || {}
  const F = FL(), x = 24, y = 16, w = W - 48, h = 72 // layout: the bar, 24pt in and 16pt down
  const g = new Group({ name: 'Stand-in / Site header', parent: f })
  if (!o.bare) B.materialPlate(g, 'Frost', p, m, x, y, w, h)
  else line(g, p, m, 96, y + h, W - 192, 1) // layout: the editorial direction draws a hairline instead
  const lx = o.bare ? 96 : x + F.textEdge
  const word = label(g, 'Prismata', `${T(m)}heading`, lx, y + 23, { weight: 800 }) // layout: centred in the bar
  let nx = lx + word.frame.width + 56 // layout: the nav begins after the wordmark
  NAV.forEach((n) => {
    const t = label(g, n, `${T(m)}body`, nx, y + 25, { weight: n === active ? 750 : 500, color: n === active ? ink(p, m, 'text') : ink(p, m, 'muted') })
    nx += t.frame.width + 32 // layout: nav spacing
  })
  buttonAtRight(g, p, m, 'quiet', 'default', o.bare ? W - 96 : x + w - F.edge, y + 12, 'Search') // layout: right end
  return g
}

// The palette picker: eight swatches of the palettes' primaries, each a Resin shell (interactive).
function palettePicker(parent, p, m, x, y, current) {
  const g = new Group({ name: 'Palette picker', parent })
  Object.keys(SEED.palettes).forEach((q, i) => {
    const s = 32, sx = x + i * (s + FL().beside) // layout: 32pt swatches, the record's 'beside' apart
    B.materialPlate(g, 'Resin', p, m, sx - 4, y - 4, s + 8, s + 8) // layout: the shell, 4pt round the swatch
    const sw = new ShapePath({ name: `Swatch / ${q}`, parent: g, shapeType: ShapePath.ShapeType.Oval, frame: new Rectangle(sx, y, s, s), style: { fills: Array.of(B.solid(B.colourRef(q, m, 'primary'))), borders: [] } })
    if (q === current) sw.style.borders = Array.of({ color: ink(p, m, 'text'), thickness: 2, position: 'Outside' })
  })
  return g
}

// A button whose right edge sits at `right` (the baseline draws from the left edge).
function buttonAtRight(parent, p, m, variant, state, right, y, text) {
  const b = B.button(parent, p, m, variant, state, 0, y, text)
  const f = b.group.frame
  b.group.frame = new Rectangle(right - b.w - (f.width - b.w) / 2, f.y, f.width, f.height)
  return b
}

// Availability (4A): one row per library, its status and a link to its docs, or Coming soon.
function availabilityRow(parent, p, m, L, x, y, w) {
  const F = FL()
  const g = new Group({ name: `Availability / ${L.name}`, parent })
  label(g, L.name, `${T(m)}subheading`, x + F.textEdge, y + 14, { weight: 700 }) // layout
  label(g, `${L.on} · ${L.status}`, `${T(m)}caption`, x + F.textEdge, y + 40, { color: ink(p, m, 'muted') }) // layout
  buttonAtRight(g, p, m, 'neutral', L.link ? 'default' : 'disabled', x + w - F.edge, y + 12, L.link || 'Coming soon')
  return g
}

// The default overlay (Glimmer) over a whole plate, clipped to the plate's corner.
function overlayOver(parent, p, m, x, y, w, h) {
  const g = B.clipGroup(parent, 'Overlay clip', new Rectangle(x, y, w, h), SEED.shape.radius)
  g.layers[0].style.fills = Array.of({ fillType: 'Color', color: '#FFFFFF00' }) // not a Prismata value: the mask is never painted
  B.overlayPlate(g, p, m, B.defaultOverlay(), 0, 0, w, h)
  return g
}

// The component page's frame shared by the three directions: the side rail and the title.
function docRail(f, p, m) {
  const F = FL(), x = 24, y = 104, w = 232, h = H - 104 - 24 // layout: the rail under the header
  B.materialPlate(f, 'Frost', p, m, x, y, w, h)
  const items = Array.of('Overview', 'Button', 'Button group', 'Toggle', 'Text field', 'Select', 'Checkbox', 'Switch', 'Slider', 'Dialog', 'Drawer', 'Toast')
  label(f, 'Components', `${T(m)}caption`, x + F.textEdge, y + F.edge + 4, { color: ink(p, m, 'muted'), weight: 700 })
  items.forEach((it, i) => {
    const iy = y + 52 + i * 44 // layout: 44pt rows
    if (it === 'Button') B.materialPlate(f, 'Haze raised', p, m, x + 8, iy - 6, w - 16, 40) // the current page, raised Haze on its Frost frame (R-9)
    label(f, it, `${T(m)}body`, x + F.textEdge, iy + 2, { weight: it === 'Button' ? 750 : 500, color: it === 'Button' ? ink(p, m, 'text') : ink(p, m, 'muted') })
  })
}
function docTitle(f, p, m, x) {
  display(f, 'Button', p, m, x, 128, 600, 56) // layout
  para(f, 'Starts an action. It rests raised, swells when you hover and dips when you press.', `${T(m)}subheading`, x, 204, 720, { color: ink(p, m, 'muted') })
  let tx = x
  Array.of('Overview', 'Anatomy', 'States', 'Accessibility').forEach((t, i) => {
    const b = B.button(f, p, m, 'quiet', i === 0 ? 'pressed' : 'default', tx, 252, t) // the open tab is the dipped (selected) state
    tx += b.w + FL().beside
  })
}

// ------------------------------------------------------------ A · The prism

function homeA(f, p, m) {
  B.plasticGround(f, p, m, W, H)
  header(f, p, m, null)
  const hd = display(f, 'Glass that answers your touch.', p, m, 96, 168, 600, 80)
  let y = hd.frame.y + hd.frame.height + 24 // layout: the record's textEdge under the headline
  const sub = para(f, 'One design system, drawn in Sketch, built for every platform.', `${T(m)}subheading`, 96, y, 520, { color: ink(p, m, 'muted') })
  y = sub.frame.y + sub.frame.height + 32 // layout
  const a = B.button(f, p, m, 'primary', 'default', 96, y, 'Get started')
  B.button(f, p, m, 'neutral', 'default', 96 + a.w + FL().beside, y, 'Explore the foundations')
  palettePicker(f, p, m, 104, y + 48 + 56, p) // layout: under the actions
  // The object: Prismata's materials stacked as panes, live (the signature).
  const o = new Group({ name: 'Signature / The materials, stacked', parent: f })
  B.materialPlate(o, 'Plastic', p, m, 736, 132, 608, 640) // layout: the back pane
  B.materialPlate(o, 'Frost', p, m, 784, 188, 520, 404) // layout
  B.materialPlate(o, 'Haze raised', p, m, 784 + 16, 188 + 72, 520 - 32, 120) // reading content on its Frost frame
  label(o, 'Frost frames what you read.', `${T(m)}heading`, 784 + 40, 188 + 108, { weight: 700 })
  label(o, 'Haze holds it.', `${T(m)}body`, 784 + 40, 188 + 142, { color: ink(p, m, 'muted') })
  B.materialPlate(o, 'Stone raised', p, m, 784 + 16, 188 + 16, 88, 36) // a board label: Stone inside the Frost frame (R-23)
  label(o, 'Frost', `${T(m)}caption`, 784 + 38, 188 + 24, { weight: 750 })
  B.materialPlate(o, 'Resin', p, m, 912, 480, 392, 232) // layout: the control plane, over the Frost
  const pr = B.button(o, p, m, 'primary', 'pressed', 912 + 32, 480 + 48, 'Pressed')
  B.button(o, p, m, 'neutral', 'hover', 912 + 32 + pr.w + FL().beside, 480 + 48, 'Hovered')
  label(o, 'Concave when pressed, convex on hover.', `${T(m)}body`, 912 + 32, 480 + 128, { color: ink(p, m, 'muted') })
  B.materialPlate(o, 'Stone raised', p, m, 912 + 32, 480 + 168, 88, 36)
  label(o, 'Resin', `${T(m)}caption`, 912 + 52, 480 + 176, { weight: 750 })
}
function pageA(f, p, m) {
  B.plasticGround(f, p, m, W, H)
  header(f, p, m, 'Components')
  docRail(f, p, m)
  const x = 304 // layout: the content column
  docTitle(f, p, m, x)
  // Specimen: the three resting states on a Frost stage.
  B.materialPlate(f, 'Frost', p, m, x, 324, 1112, 176) // layout
  let sx = x + 72
  Array.of(['default', 'At rest'], ['hover', 'Hovered: convex'], ['pressed', 'Pressed: concave']).forEach((s) => {
    B.button(f, p, m, 'primary', s[0], sx, 324 + 48, 'Publish')
    label(f, s[1], `${T(m)}caption`, sx, 324 + 116, { color: ink(p, m, 'muted') })
    sx += 344 // layout: three columns
  })
  // Availability (4A): five libraries, two columns of rows.
  label(f, 'Availability', `${T(m)}title`, x, 524, { weight: 700 })
  B.materialPlate(f, 'Frost', p, m, x, 572, 1112, 16 + 3 * 80 + 8) // layout: three 72pt rows, 8pt apart
  const cw = (1112 - 48) / 2 // layout: two columns, 16pt apart
  LIBS.forEach((L, i) => {
    const cx = x + 16 + (i < 3 ? 0 : cw + 16), ry = 572 + 16 + (i % 3) * 80
    B.materialPlate(f, 'Haze raised', p, m, cx, ry, cw, 72)
    availabilityRow(f, p, m, L, cx, ry, cw)
  })
}

// ------------------------------------------------------------ B · Made of glass

function homeB(f, p, m) {
  B.plasticGround(f, p, m, W, H)
  header(f, p, m, null)
  display(f, 'A design system made of glass.', p, m, 96, 176, 560, 72)
  para(f, 'Every page here is built from the material it documents.', `${T(m)}subheading`, 96, 376, 500, { color: ink(p, m, 'muted') })
  const a = B.button(f, p, m, 'primary', 'default', 96, 440, 'Get started')
  B.button(f, p, m, 'neutral', 'default', 96 + a.w + FL().beside, 440, 'Explore the foundations')
  // The product, live (the signature): a working screen of Prismata surfaces, a dialog over Glimmer.
  const o = new Group({ name: 'Signature / A product, made of Prismata', parent: f })
  const px = 680, py = 120, pw = 664, ph = 560 // layout: the product's ground
  B.materialPlate(o, 'Plastic', p, m, px, py, pw, ph)
  B.materialPlate(o, 'Frost', p, m, px + 16, py + 16, 220, ph - 32) // layout: the product's own side panel
  Array.of('Reports', 'Drafts', 'Shared', 'Archive').forEach((t, i) => {
    if (i === 0) B.materialPlate(o, 'Haze raised', p, m, px + 24, py + 40 + i * 44 - 6, 204, 40)
    label(o, t, `${T(m)}body`, px + 40, py + 42 + i * 44, { weight: i === 0 ? 750 : 500, color: i === 0 ? ink(p, m, 'text') : ink(p, m, 'muted') })
  })
  B.materialPlate(o, 'Frost', p, m, px + 252, py + 16, pw - 268, ph - 32) // layout: the reading frame
  Array.of(0, 1, 2).forEach((i) => B.materialPlate(o, 'Haze raised', p, m, px + 268, py + 32 + i * 112, pw - 300, 96)) // layout: three cards
  label(o, 'Quarterly report', `${T(m)}heading`, px + 292, py + 56, { weight: 700 })
  // The overlay and the dialog, over the product's lower right.
  overlayOver(o, p, m, px, py, pw, ph)
  const dx = px + (pw - 344) / 2, dy = py + (ph - 220) / 2, dw = 344, dh = 220, pad = 16 // layout: the dialog; 16pt is the Resin frame's padding
  B.dialogPlate(o, p, m, dx, dy, dw, dh)
  B.materialPlate(o, 'Haze', p, m, dx + pad, dy + pad, dw - 2 * pad, 116) // the reading surface inside the Resin frame
  label(o, 'Publish this report?', `${T(m)}heading`, dx + pad + 20, dy + pad + 20, { weight: 700 })
  para(o, 'Everyone in your team will see it.', `${T(m)}body`, dx + pad + 20, dy + pad + 56, dw - 2 * pad - 40, { color: ink(p, m, 'muted') })
  const pb = B.button(o, p, m, 'primary', 'hover', dx + dw - pad - 112, dy + dh - pad - 48, 'Publish')
  B.button(o, p, m, 'neutral', 'default', dx + dw - pad - 112 - 16 - 104, dy + dh - pad - 48, 'Cancel')
  // The theme bar: re-palette, re-overlay and re-light the product (Resin: interactive).
  const tx = 96, ty = 728, tw = W - 192, th = 124 // layout
  B.materialPlate(f, 'Resin', p, m, tx, ty, tw, th)
  label(f, 'Palette', `${T(m)}caption`, tx + 32, ty + 24, { weight: 750 })
  palettePicker(f, p, m, tx + 36, ty + 60, p)
  label(f, 'Overlay', `${T(m)}caption`, tx + 420, ty + 24, { weight: 750 })
  let ox = tx + 420
  Array.of('Glimmer', 'Reverie', 'Oasis', 'Aura', 'Sky').forEach((n, i) => {
    const b = B.button(f, p, m, 'quiet', i === 0 ? 'pressed' : 'default', ox, ty + 52, n) // the chosen overlay, dipped
    ox += b.w + 8 // layout: a set of five
  })
  const ax = ox + 40, aw = tx + tw - 40 - ax // layout: the track takes what the overlays leave
  label(f, 'Atmosphere', `${T(m)}caption`, ax, ty + 24, { weight: 750 })
  B.materialPlate(f, 'Haze dipped', p, m, ax, ty + 68, aw, 16) // the track: a dipped well (9A)
  B.materialPlate(f, 'Resin', p, m, ax + aw - 32, ty + 60, 32, 32) // the thumb at 100 (R-52 3A)
}
function pageB(f, p, m) {
  B.plasticGround(f, p, m, W, H)
  header(f, p, m, 'Components')
  docRail(f, p, m)
  const x = 304
  docTitle(f, p, m, x)
  // Specimen in context: the button where it lives, with its controls beside it.
  B.materialPlate(f, 'Plastic', p, m, x, 324, 760, 252) // layout: the scene
  overlayOver(f, p, m, x, 324, 760, 252)
  const dx = x + 180, dy = 324 + 30, dw = 400, dh = 192, pad = 16 // layout
  B.dialogPlate(f, p, m, dx, dy, dw, dh)
  B.materialPlate(f, 'Haze', p, m, dx + pad, dy + pad, dw - 2 * pad, 96)
  label(f, 'Publish this report?', `${T(m)}heading`, dx + pad + 20, dy + pad + 20, { weight: 700 })
  B.button(f, p, m, 'neutral', 'default', dx + dw - pad - 232, dy + dh - pad - 48, 'Cancel')
  B.button(f, p, m, 'primary', 'pressed', dx + dw - pad - 112, dy + dh - pad - 48, 'Publish')
  B.materialPlate(f, 'Frost', p, m, x + 776, 324, 336, 252) // layout: the controls
  label(f, 'State', `${T(m)}caption`, x + 776 + 24, 324 + 20, { weight: 750 })
  Array.of('Rest', 'Hover', 'Pressed', 'Loading').forEach((s, i) => {
    B.button(f, p, m, 'quiet', s === 'Pressed' ? 'pressed' : 'default', x + 776 + 16 + (i % 2) * 152, 324 + 48 + Math.floor(i / 2) * 60, s) // layout: two by two
  })
  label(f, 'Variant', `${T(m)}caption`, x + 776 + 24, 324 + 176, { weight: 750 })
  label(f, 'Primary', `${T(m)}body`, x + 776 + 24, 324 + 200, { weight: 600 })
  // Availability (4A): one Frost card per library.
  label(f, 'Availability', `${T(m)}title`, x, 604, { weight: 700 })
  const cw = (1112 - 4 * 16) / 5 // layout: five cards, 16pt apart
  LIBS.forEach((L, i) => {
    const cx = x + i * (cw + 16), cy = 652
    B.materialPlate(f, 'Frost', p, m, cx, cy, cw, 220)
    B.materialPlate(f, 'Haze raised', p, m, cx + 8, cy + 8, cw - 16, 112)
    para(f, L.name, `${T(m)}subheading`, cx + 28, cy + 28, cw - 56, { weight: 700 })
    para(f, `${L.on}. ${L.status}.`, `${T(m)}caption`, cx + 28, cy + 56, cw - 56, { color: ink(p, m, 'muted') })
    B.button(f, p, m, 'neutral', L.link ? 'default' : 'disabled', cx + 16, cy + 220 - 16 - 48, L.link ? 'Open the docs' : 'Coming soon', null, { w: cw - 32 })
  })
}

// ------------------------------------------------------------ C · The specimen

function homeC(f, p, m) {
  B.plasticGround(f, p, m, W, H)
  header(f, p, m, null, { bare: true })
  display(f, 'Every surface bends to your touch.', p, m, 96, 152, 880, 96)
  para(f, 'Light on one edge, shade on the other, in eight palettes.', `${T(m)}subheading`, 96, 420, 480, { color: ink(p, m, 'muted') })
  const a = B.button(f, p, m, 'primary', 'default', 96, 484, 'Get started')
  B.button(f, p, m, 'neutral', 'default', 96 + a.w + FL().beside, 484, 'Explore the foundations')
  line(f, p, m, 96, 600, W - 192, 1) // layout: the editorial grid's rule
  // The specimen (the signature): the button's shell at four times its size, keyed.
  const o = new Group({ name: 'Signature / The button at 4x (stand-in scale)', parent: f })
  const sx = 704, sy = 636, sw = 560, sh = 192 // layout: 4x of a 48pt control
  // The record's own primary button, scaled with its styles (shadows, rim, light) by Sketch.
  const b = B.button(o, p, m, 'primary', 'hover', 0, 0, 'Publish')
  let scaled = false
  try { b.group.sketchObject.multiplyBy(4); scaled = true } catch (e) { LOG.warnings.push(`multiplyBy: ${e}`) }
  const bf = b.group.frame
  b.group.frame = new Rectangle(sx + (sw - bf.width) / 2, sy + (sh - bf.height) / 2, bf.width, bf.height)
  LOG.specimenScaled = scaled
  const K = b.group.frame // the keys sit round the button as drawn (layout)
  Array.of(['1', 'Lit edge', K.x + 48, K.y - 28], ['2', 'Face', K.x + K.width / 2 - 24, K.y - 28], ['3', 'Shade', K.x + K.width - 140, K.y + K.height + 8], ['4', 'Rim', K.x + K.width + 16, K.y + K.height / 2 - 10]).forEach((k) => {
    label(o, `${k[0]}  ${k[1]}`, `${T(m)}caption`, k[2], k[3], { weight: 750 })
  })
  para(f, 'Look closer: the lit edge, the face, the shade and the rim, on one button.', `${T(m)}body`, 96, 640, 440, { color: ink(p, m, 'muted') })
}
function pageC(f, p, m) {
  B.plasticGround(f, p, m, W, H)
  header(f, p, m, 'Components', { bare: true })
  const x = 96 // layout: the editorial column, no rail
  const hd = display(f, 'Button', p, m, x, 116, 600, 64)
  para(f, 'Starts an action. It rests raised, swells when you hover and dips when you press.', `${T(m)}subheading`, x, hd.frame.y + hd.frame.height + 12, 1000, { color: ink(p, m, 'muted') })
  line(f, p, m, x, 252, W - 192, 1)
  let sx = x
  const cw = (W - 192 - 3 * 16) / 4 // layout: four cells, 16pt apart
  Array.of(['default', 'At rest'], ['hover', 'Hover: convex'], ['pressed', 'Pressed: concave'], ['loading', 'Loading: held']).forEach((s, i) => {
    B.materialPlate(f, 'Frost', p, m, sx, 268, cw, 168) // layout: a cell per state
    const b = B.button(f, p, m, 'primary', s[0], sx + (cw - 120) / 2, 268 + 40, 'Publish')
    label(f, `${i + 1}  ${s[1]}`, `${T(m)}caption`, sx + 24, 268 + 128, { weight: 750 })
    sx += cw + 16
  })
  line(f, p, m, x, 460, W - 192, 1)
  label(f, 'Availability', `${T(m)}title`, x, 480, { weight: 700 })
  LIBS.forEach((L, i) => {
    const ry = 528 + i * 68 // layout: 68pt table rows, the button centred in each
    label(f, L.name, `${T(m)}body`, x, ry + 22, { weight: 700 })
    label(f, L.on, `${T(m)}body`, x + 320, ry + 22, { color: ink(p, m, 'muted') })
    label(f, L.status, `${T(m)}body`, x + 680, ry + 22, { color: ink(p, m, 'muted') })
    buttonAtRight(f, p, m, 'neutral', L.link ? 'default' : 'disabled', W - 96, ry + 10, L.link || 'Coming soon')
    line(f, p, m, x, ry + 67, W - 192, 1)
  })
}

// ------------------------------------------------------------ build

const DIRS = Array.of(
  { key: 'A The prism', palette: 'graphite', home: homeA, page: pageA },
  { key: 'B Made of glass', palette: 'harbor', home: homeB, page: pageB },
  { key: 'C The specimen', palette: 'ember', home: homeC, page: pageC },
)

// biome-ignore lint/correctness/noUnusedVariables: Sketch calls this handler by name (manifest.json)
function onBuild(context) {
  const ROOT = designRoot(context)
  const OUT = `${ROOT}/site-directions.sketch`
  const LOGP = `${ROOT}/build-log.json`
  LOG = { at: new Date().toISOString(), ok: false, stage: 'mockup', boards: [], warnings: [] }
  try {
    B = loadBaseline()
    SEED = JSON.parse(readFile(`${BASE}/record/seed.json`))
    const grain = NSImage.alloc().initWithContentsOfFile(`${BASE}/assets/grain.png`)
    B.init(SEED, grain)
    LOG.record = { generated: SEED.$generated, core: SEED.core }
    framework('CoreText')
    CTFontManagerRegisterFontsForURL(NSURL.fileURLWithPath(B.fontFile), 1, null)
    Document.getDocuments().forEach((d) => {
      if (d.path && String(d.path) === OUT) d.close()
    })
    const doc = new Document()
    B.buildSwatches(doc)
    B.buildTextStyles(doc)
    B.buildLayerStyles(doc)
    const page = doc.selectedPage
    page.name = 'Directions'
    DIRS.forEach((D, di) => {
      const x = di * (W + GAP) // layout: a column per direction
      Array.of(['Home', D.home], ['Button', D.page]).forEach((pg, pi) => {
        MODES.forEach((m, mi) => {
          const y = (pi * 2 + mi) * (H + GAP) // layout: home light, home dark, page light, page dark
          const name = `${D.key} / ${pg[0]} / ${B.cap(m)}`
          const f = B.frame(page, name, x, y, W, H)
          pg[1](f, D.palette, m)
          LOG.boards.push(name)
        })
      })
    })
    LOG.baselineWarnings = B.log().warnings
    doc.save(OUT, {}, (err) => {
      LOG.saved = err ? String(err) : OUT
      LOG.ok = !err
      writeFile(LOGP, JSON.stringify(LOG, null, 1))
    })
    writeFile(LOGP, JSON.stringify(LOG, null, 1))
  } catch (e) {
    LOG.error = `${String(e)}\n${e.stack || ''}`
    writeFile(LOGP, JSON.stringify(LOG, null, 1))
  }
}
