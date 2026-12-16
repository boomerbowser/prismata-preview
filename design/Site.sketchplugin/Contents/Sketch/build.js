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
function palettePicker(parent, p, m, x, y, current, size, gap) {
  const g = new Group({ name: 'Palette picker', parent })
  Object.keys(SEED.palettes).forEach((q, i) => {
    const s = size || 32, sx = x + i * (s + (gap || FL().beside)) // layout: 32pt swatches, the record's 'beside' apart (28 and 12 on a phone)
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
  label(g, `${L.on}. ${L.status}.`, `${T(m)}caption`, x + F.textEdge, y + 40, { color: ink(p, m, 'muted') }) // layout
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
    if (it === 'Button') B.materialPlate(f, 'Haze raised', p, m, x + 8, iy - 8, w - 16, 44) // the current page, raised Haze on its Frost frame (R-9); 44pt keeps 8pt round its text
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

// ------------------------------------------------------------ the example (A, refined)

// A Stone label inside a Frost frame (Stone on Frost as frame, R-9): names a layer's material and effect.
function stoneLabel(parent, p, m, str, x, y) {
  const g = new Group({ name: `Label / ${str}`, parent })
  const t = label(g, str, `${T(m)}caption`, 0, 0, { weight: 750 })
  const SM = SEED.spacingProposal.densities.comfortable.small // a label is a small element: its floors (R-46)
  const h = Math.ceil(t.frame.height + 2 * SM.edge), padX = SM.textEdge
  B.materialPlate(g, 'Stone raised', p, m, x, y, Math.round(t.frame.width + 2 * padX), h)
  t.index = g.layers.length - 1
  t.frame = new Rectangle(x + padX, y + (h - t.frame.height) / 2, t.frame.width, t.frame.height)
  return h
}

// The record's rest levels, from sunk in to floating (neumorphicMotion.ruled.restLevel, plus
// dipped below the page), and the plain words the site uses for each.
const LEVELS = Array.of('dipped', 'flat', 'content', 'panel', 'float')
const LEVEL_WORD = { 'dipped': 'Sinks in', 'flat': 'Flat', 'content': 'Raised', 'panel': 'Panel', 'float': 'Floats' } // quoted: CocoaScript reads `float` as reserved

// A depth meter: five steps, filled up to the level (card option 2). A meter, not decoration: it
// is the reading of each part's depth.
function depthMeter(parent, p, m, x, y, level) {
  const g = new Group({ name: `Depth / ${level}`, parent })
  const n = LEVELS.indexOf(level)
  LEVELS.forEach((L, i) => {
    const h = 6 + i * 4, bx = x + i * 9 // layout: five rising steps, 6pt wide, 3pt apart
    new ShapePath({ name: `Step ${L}`, parent: g, frame: new Rectangle(bx, y + 22 - h, 6, h), style: { fills: Array.of(B.solid(B.colourRef(p, m, i <= n ? 'text' : 'edge'))), borders: [] } })
  })
  return 44 // layout: the meter's width
}

// The signature: one Frost card whose depth says what each part is for (R-32: elevation carries
// priority). You read on raised Haze, type into a dipped well inside a Resin shell (9A, R-50),
// and act on Resin buttons, convex on hover and concave when pressed. One column, so it keeps its
// shape from a desktop hero down to a phone.
//   opts.labels: 'stone' (a plain-words Stone label over each layer), 'meter' (a depth meter and
//   its word over each layer, for phones) or 'none'.
// Returns { h, parts }: the card's height and where each part sits, for annotations.
function exampleCard(parent, p, m, x, y, w, opts) {
  const o = opts || {}
  const F = FL(), pad = F.nest, lg = 8, gap = 24 // layout: frame padding (nest floor), label gap, layer gap
  const g = new Group({ name: 'Signature / Depth tells you what to do', parent })
  const iw = w - 2 * pad, parts = []
  let cy = y + pad
  const tag = (purpose, level) => {
    const str = `${LEVEL_WORD[level]}: ${purpose}` // the depth, then what it is for
    if (o.labels === 'stone') cy += stoneLabel(g, p, m, str, x + pad, cy) + lg
    if (o.labels === 'meter') {
      const mw = depthMeter(g, p, m, x + pad + 4, cy, level)
      label(g, str, `${T(m)}caption`, x + pad + 4 + mw + 8, cy + 6, { weight: 750 })
      cy += 28 + lg
    }
  }
  // Read.
  tag('to read', 'content')
  const hd = label(g, 'Share this palette', `${T(m)}heading`, x + pad + F.textEdge, cy + 22, { weight: 700 })
  const bd = para(g, `${B.cap(p)}, ${m}. Anyone with the link can view it.`, `${T(m)}body`, x + pad + F.textEdge, cy + 56, iw - 2 * F.textEdge, { color: ink(p, m, 'muted') })
  const hh = bd.frame.y + bd.frame.height + 22 - cy // layout: the plate grows with its text
  const haze = B.materialPlate(g, 'Haze raised', p, m, x + pad, cy, iw, hh)
  haze.index = hd.index // under its text
  parts.push({ key: 'read', y: cy, h: hh, level: 'content', text: 'What you read is raised' })
  cy += hh + gap
  // Type: a dipped Haze well in a Resin shell, at R-50's rim.
  tag('to type', 'dipped')
  const rim = F.nest - SEED.spacingProposal.fieldRim.drop, well = SEED.inputGeometry.field.minH
  B.materialPlate(g, 'Resin', p, m, x + pad, cy, iw, well + 2 * rim)
  B.materialPlate(g, 'Haze dipped', p, m, x + pad + rim, cy + rim, iw - 2 * rim, well)
  const ph = label(g, 'Add a name or email', `${T(m)}body`, x + pad + rim + F.textEdge, 0, { color: ink(p, m, 'muted') }) // the value starts 24pt in (R-50)
  ph.frame = new Rectangle(ph.frame.x, cy + rim + (well - ph.frame.height) / 2, ph.frame.width, ph.frame.height) // centred in the well
  parts.push({ key: 'shell', y: cy, h: rim, level: 'float', text: 'The field floats' })
  parts.push({ key: 'well', y: cy + rim, h: well, level: 'dipped', text: 'Where you type sinks in' })
  cy += well + 2 * rim + gap
  // Press: Resin buttons, convex on hover, concave when pressed.
  tag('to press', 'float')
  const b1 = B.button(g, p, m, 'neutral', 'hover', x + pad, cy, 'Copy link')
  B.button(g, p, m, 'primary', 'pressed', x + pad + b1.w + F.beside, cy, 'Share')
  parts.push({ key: 'hover', y: cy, h: SEED.control.height / 2, level: 'float', text: 'A button swells on hover' })
  parts.push({ key: 'press', y: cy + SEED.control.height / 2, h: SEED.control.height / 2, level: 'dipped', text: 'and sinks when pressed' })
  cy += SEED.control.height + pad
  const h = cy - y
  const frost = B.materialPlate(g, 'Frost', p, m, x, y, w, h) // drawn last at its measured height, sent to the back
  frost.index = 0
  parts.unshift({ key: 'frame', y, h: 40, level: 'panel', text: 'The card is a Frost panel' })
  g.adjustToFit()
  return { h, parts }
}

// The card options board (16 December, "Revise the card first"): one option at one width.
function cardOption(f, p, m, kind, phone) {
  const Wd = phone ? PW : 840, M = phone ? PM : 48 // layout: a phone, or a desktop hero's right half
  B.plasticGround(f, p, m, Wd, f.frame.height)
  let y = M
  const cw = phone ? Wd - 2 * M : 480 // layout: the card's width in the hero
  if (kind === 'plain') {
    y += exampleCard(f, p, m, M, y, cw, { labels: 'stone' }).h
  } else {
    if (phone) {
      y += exampleCard(f, p, m, M, y, cw, { labels: 'meter' }).h
    } else {
      const r = exampleCard(f, p, m, M, y, cw, { labels: 'none' })
      const ax = M + cw + 40 // layout: the annotation column
      r.parts.forEach((pt) => {
        const cyp = pt.y + pt.h / 2 - 11
        line(f, p, m, M + cw + 8, cyp + 11, 24, 1) // a short leader from the card's edge
        const mw = depthMeter(f, p, m, ax, cyp, pt.level)
        label(f, pt.text, `${T(m)}caption`, ax + mw + 8, cyp + 3, { weight: 750 })
      })
      y += r.h
    }
  }
  return y + M
}

// ------------------------------------------------------------ desktop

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
  const cw = 560, ch = 428 // layout: the card's height at this width, as exampleCard measures it (checked in the log)
  LOG.cardHeight = exampleCard(f, p, m, W - 96 - cw, Math.round(104 + (H - 104 - ch) / 2), cw, { labels: 'stone' }).h
}
function pageA(f, p, m) {
  B.plasticGround(f, p, m, W, H)
  header(f, p, m, 'Components')
  docRail(f, p, m)
  const x = 304 // layout: the content column
  docTitle(f, p, m, x)
  B.materialPlate(f, 'Frost', p, m, x, 324, 1112, 176) // layout
  let sx = x + 72
  Array.of(['default', 'At rest'], ['hover', 'Hovered: convex'], ['pressed', 'Pressed: concave']).forEach((s) => {
    B.button(f, p, m, 'primary', s[0], sx, 324 + 48, 'Publish')
    label(f, s[1], `${T(m)}caption`, sx, 324 + 116, { color: ink(p, m, 'muted') })
    sx += 344 // layout: three columns
  })
  label(f, 'Availability', `${T(m)}title`, x, 524, { weight: 700 })
  B.materialPlate(f, 'Frost', p, m, x, 572, 1112, 16 + 3 * 80 + 8) // layout: three 72pt rows, 8pt apart
  const cw = (1112 - 48) / 2 // layout: two columns, 16pt apart
  LIBS.forEach((L, i) => {
    const cx = x + 16 + (i < 3 ? 0 : cw + 16), ry = 572 + 16 + (i % 3) * 80
    B.materialPlate(f, 'Haze raised', p, m, cx, ry, cw, 72)
    availabilityRow(f, p, m, L, cx, ry, cw)
  })
}

// ------------------------------------------------------------ phone

const PW = 390, PH = 844, PM = 16 // layout: a phone's width, its first screen, the page margin

// Stand-in: the site header on a phone, a Frost bar with the wordmark and a menu button.
function phoneHeader(f, p, m) {
  const g = new Group({ name: 'Stand-in / Site header (phone)', parent: f })
  B.materialPlate(g, 'Frost', p, m, 12, 12, PW - 24, 64) // layout
  label(g, 'Prismata', `${T(m)}heading`, 12 + FL().textEdge, 12 + 19, { weight: 800 })
  buttonAtRight(g, p, m, 'quiet', 'default', PW - 12 - 8, 12 + 8, 'Menu')
  return 12 + 64
}
function homeAPhone(f, p, m) {
  B.plasticGround(f, p, m, PW, f.frame.height)
  let y = phoneHeader(f, p, m) + 40 // layout
  const hd = display(f, 'Glass that answers your touch.', p, m, PM, y, PW - 2 * PM, 48)
  y = hd.frame.y + hd.frame.height + 16
  const sub = para(f, 'One design system, drawn in Sketch, built for every platform.', `${T(m)}subheading`, PM, y, PW - 2 * PM, { color: ink(p, m, 'muted') })
  y = sub.frame.y + sub.frame.height + 24
  B.button(f, p, m, 'primary', 'default', PM, y, 'Get started', null, { w: PW - 2 * PM }) // full width on a phone
  y += 48 + FL().gap
  B.button(f, p, m, 'neutral', 'default', PM, y, 'Explore the foundations', null, { w: PW - 2 * PM })
  y += 48 + 32
  palettePicker(f, p, m, PM + 13, y, p, 28, 12) // layout: centred, 28pt swatches 12pt apart
  y += 28 + 40
  return y + exampleCard(f, p, m, PM, y, PW - 2 * PM, { labels: 'stone' }).h + 40
}
function pageAPhone(f, p, m) {
  B.plasticGround(f, p, m, PW, f.frame.height)
  const F = FL(), iw = PW - 2 * PM
  let y = phoneHeader(f, p, m) + 32
  label(f, 'Components', `${T(m)}caption`, PM, y, { color: ink(p, m, 'muted'), weight: 700 })
  y += 28
  const hd = display(f, 'Button', p, m, PM, y, iw, 44)
  y = hd.frame.y + hd.frame.height + 12
  const d = para(f, 'Starts an action. It rests raised, swells when you hover and dips when you press.', `${T(m)}body`, PM, y, iw, { color: ink(p, m, 'muted') })
  y = d.frame.y + d.frame.height + 24
  let tx = PM
  Array.of('Overview', 'Anatomy', 'States').forEach((t, i) => { // the tabs scroll sideways; three fit
    const b = B.button(f, p, m, 'quiet', i === 0 ? 'pressed' : 'default', tx, y, t)
    tx += b.w + FL().beside // the third runs past the screen's edge: the strip scrolls sideways
  })
  y += 48 + 24
  // The states, one a row.
  const sh = 3 * 72 + 2 * F.nest // layout: three 72pt rows inside the frame's padding
  B.materialPlate(f, 'Frost', p, m, PM, y, iw, sh)
  Array.of(['default', 'At rest'], ['hover', 'Hovered: convex'], ['pressed', 'Pressed: concave']).forEach((s, i) => {
    const ry = y + F.nest + i * 72
    B.button(f, p, m, 'primary', s[0], PM + F.textEdge, ry + 12, 'Publish')
    label(f, s[1], `${T(m)}caption`, PM + F.textEdge + 140, ry + 28, { color: ink(p, m, 'muted') })
  })
  y += sh + 32
  label(f, 'Availability', `${T(m)}title`, PM, y, { weight: 700 })
  y += 44
  const rh = 136, rows = LIBS.length // layout: a row stacks its name, its line and a full-width button
  B.materialPlate(f, 'Frost', p, m, PM, y, iw, F.nest * 2 + rows * rh + (rows - 1) * 8)
  LIBS.forEach((L, i) => {
    const ry = y + F.nest + i * (rh + 8), rx = PM + 8, rw = iw - 16
    B.materialPlate(f, 'Haze raised', p, m, rx, ry, rw, rh)
    label(f, L.name, `${T(m)}subheading`, rx + F.textEdge, ry + 16, { weight: 700 })
    label(f, `${L.on}. ${L.status}.`, `${T(m)}caption`, rx + F.textEdge, ry + 42, { color: ink(p, m, 'muted') })
    B.button(f, p, m, 'neutral', L.link ? 'default' : 'disabled', rx + 16, ry + rh - 16 - 48, L.link || 'Coming soon', null, { w: rw - 32 })
  })
  return y + F.nest * 2 + rows * (rh + 8) + 32
}

// ------------------------------------------------------------ build

const PALETTE = 'graphite' // Claude's call for A (NOTES.md)

// biome-ignore lint/correctness/noUnusedVariables: Sketch calls this handler by name (manifest.json)
function onBuild(context) {
  const ROOT = designRoot(context)
  const OUT = `${ROOT}/site-a.sketch`
  const LOGP = `${ROOT}/build-log.json`
  LOG = { at: new Date().toISOString(), ok: false, stage: 'mockup', direction: 'A', boards: [], warnings: [] }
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
    page.name = 'A The prism'
    MODES.forEach((m, mi) => {
      const y = mi * (2 * H + 2 * GAP + 2000) // layout: light above dark
      const mode = B.cap(m)
      Array.of(['Home', homeA], ['Button', pageA]).forEach((pg, pi) => {
        const f = B.frame(page, `A / ${pg[0]} / Desktop / ${mode}`, 0, y + pi * (H + GAP), W, H)
        pg[1](f, PALETTE, m)
        LOG.boards.push(f.name)
      })
      // Phones: drawn once on a throwaway board to measure, then again at their exact height.
      // The first 844pt is the first screen.
      Array.of(['Home', homeAPhone], ['Button', pageAPhone]).forEach((pg, pi) => {
        const tmp = B.frame(page, 'measure', -9999, 0, PW, 3000)
        const h = Math.max(PH, Math.ceil(pg[1](tmp, PALETTE, m)))
        tmp.remove()
        const f = B.frame(page, `A / ${pg[0]} / Phone / ${mode}`, W + GAP + pi * (PW + GAP), y, PW, h)
        pg[1](f, PALETTE, m)
        LOG.boards.push(`${f.name} (${h}pt)`)
      })
    })
    // Card options (16 December): three refinements of the card, at a hero's width and a phone's.
    const op = new sketch.Page({ name: 'Card options', parent: doc })
    MODES.forEach((m, mi) => {
      const mode = B.cap(m)
      Array.of('plain', 'meter').forEach((k, ki) => { // the exploded card was dropped: it put Haze and Stone on Plastic (R-10)
        Array.of(false, true).forEach((phone, pi) => {
          const bw = phone ? PW : 840
          const tmp = B.frame(op, 'measure', -9999, 0, bw, 3000)
          const h = Math.ceil(cardOption(tmp, PALETTE, m, k, phone))
          tmp.remove()
          const x = ki * (840 + PW + 2 * GAP) + (phone ? 840 + GAP : 0) // layout: an option's desktop then phone
          const f = B.frame(op, `Card ${ki === 0 ? 1 : 2} ${k} / ${phone ? 'Phone' : 'Desktop'} / ${mode}`, x, mi * 1400, bw, h)
          cardOption(f, PALETTE, m, k, phone)
          LOG.boards.push(`${f.name} (${h}pt)`)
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
