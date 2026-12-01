<script setup>
/* The Playground: Prismata on a working canvas, with every preference the
 * library resolves under the reader's hand.
 *
 * The page holds no token value. Preferences are normalised, resolved,
 * audited and exported by the library (`Prismata`, in @prismata/core's
 * prismata.js), and shared with every other page through one saved record.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch, watchEffect } from 'vue';
import { announce, stage } from '../composables/announce.js';
import { startEditor } from '../composables/editor.js';
import { usePage } from '../composables/page.js';
import { preferences, reapplyPreferences, resetPreferences, setPreferences } from '../composables/preferences.js';
import { vRange } from '../composables/range.js';

const { version, data } = usePage();
const { palettes, rhythm, atmosphereStyles, fidelityTiers } = data;
const capital = (word) => word[0].toUpperCase() + word.slice(1);
const library = () => window.Prismata;
const motion = () => window.PrismataMotion;

/* The reader's preferences once the page has mounted, and the library's
   defaults until then, which is what the server rendered. */
const prefs = computed(() => preferences.state ?? data.defaults);
const mode = computed(() => (preferences.ready ? preferences.mode : data.defaults.mode));

const authored = computed(() => palettes.find((p) => p.key === prefs.value.palette));
const paletteName = computed(() => authored.value?.name ?? prefs.value.palette.name);
const paletteSeed = computed(() => authored.value?.seed ?? prefs.value.palette.seed);

/* Figures the library calculates in the browser, from the current tokens. */
const audit = computed(() => (preferences.ready ? library().audit(prefs.value, mode.value) : []));
const contrast = computed(() => (audit.value.length ? `${audit.value[0].ratio.toFixed(2)}:1` : '—'));
/* The version is the installed package's, which the build read. The library's
   own `Prismata.version` is its token source's, and that still says 2.0.0. */
const configuration = computed(() => (preferences.ready
  ? JSON.stringify({ system: 'Prismata', version, ...prefs.value }, null, 2) : ''));

const saved = ref(false);
const status = computed(() => {
  if (saved.value) {
    return preferences.storage ? 'Preferences saved in this browser.' : 'Storage unavailable; controls still work for this visit.';
  }
  return preferences.storage ? 'Changes stay in this browser.' : 'Storage unavailable; controls work for this visit.';
});

function change(delta, description) {
  setPreferences(delta);
  saved.value = true;
  if (description) announce(description);
}
const choosePalette = (p) => change({ palette: p.key }, `${p.name} palette selected.`);
function changeSpeed(event) {
  motion().stopAll();
  change({ motionSpeed: Number(event.target.value) }, 'Animation speed updated.');
}
function reset() {
  resetPreferences();
  saved.value = true;
  announce('Default Prismata settings restored.');
}

/* A select's value is a property, never an attribute. */
const fontField = ref(null);
const styleField = ref(null);

/* Atmosphere style (3.1): which of Plastic's atmospheres the page wears. The
   first in the library's list is the default, and is no attribute at all. */
const chooseStyle = (name) => change({ atmosphereStyle: name }, `${capital(name)} atmosphere selected.`);

/* A generated palette (3.1). The library builds both modes from one colour
   and refuses a palette that misses a contrast floor, so what it returns is
   safe to wear; what it throws is the floor that failed. */
const brandField = ref(null);
const brandInvalid = ref(false);
const brandStatus = ref('Any colour, as #RRGGBB. The library generates both modes from it and checks every contrast floor.');
function generate() {
  const entered = brandField.value.value.trim().replace(/^#?/, '#');
  if (!/^#[0-9a-f]{6}$/i.test(entered)) {
    brandInvalid.value = true;
    brandStatus.value = 'Enter the colour as six hexadecimal digits, such as #2758E8.';
    return;
  }
  try {
    const palette = window.PrismataCore.palette.generatePalette({ seed: entered, name: 'Custom' });
    change({ palette }, `Palette generated from ${palette.seed}.`);
    brandStatus.value = `Generated from ${palette.seed}. ${palette.checks.length} contrast floors checked across both modes; all cleared.`;
  } catch (error) {
    brandInvalid.value = true;
    brandStatus.value = error.message;
  }
}

/* Fidelity tiers (3.1), on the canvas alone and for this visit: every other
   surface on the site stays at Baseline, the approved rendering. The library
   resolves the request, so an accessibility setting always renders Baseline. */
const fidelity = ref('baseline');
const fidelityApplied = ref('baseline');
let stopFidelity = null;
function applyFidelity() {
  const core = window.PrismataCore?.fidelity;
  const canvas = document.getElementById('stage');
  if (!core || !canvas) return;
  const resolved = core.resolveFidelity({
    requested: fidelity.value,
    effects: prefs.value.reduced ? 'opaque' : 'full',
    signals: {
      reducedTransparency: matchMedia('(prefers-reduced-transparency: reduce)').matches,
      forcedColors: matchMedia('(forced-colors: active)').matches,
    },
  });
  stopFidelity?.();
  core.applyFidelity(canvas, resolved.tier);
  stopFidelity = core.enhance(canvas);
  fidelityApplied.value = resolved.tier;
}
function chooseFidelity(tier) {
  fidelity.value = tier;
  applyFidelity();
  announce(`${capital(tier)} fidelity selected for the canvas.`);
}
const FIDELITY_NOTES = {
  baseline: 'Baseline is the approved rendering, and what the rest of this site uses.',
  full: 'Full adds rim lensing and a highlight that follows the light, on this canvas only.',
  lite: 'Lite draws this canvas with no live backdrop blur, for a device that cannot afford one.',
};
const fidelityNote = computed(() => (fidelityApplied.value === fidelity.value
  ? FIDELITY_NOTES[fidelity.value]
  : 'An accessibility setting is on, so the canvas renders Baseline.'));

/* The canvas. */
const SCENES = { workspace: 'Workspace', conversation: 'Conversation', library: 'Library' };
const scene = ref('workspace');
const narrow = ref(false);
const productName = ref('Studio');
const introduction = ref(true);

/* The scene dock's selection is Prismata's travelling pill: placed on load, on
   resize and when fonts arrive without moving, and travelled when a scene is
   chosen. Without PrismataMotion.travel each button paints its own selection. */
const pill = ref(null);
/* A resize during a travel (the chosen label turning heavier widens the row)
   is not followed at once, which would cancel the travel; the pill is placed
   again when it lands. */
let stale = false;
let resize = null;
function placeScene(instant) {
  const el = pill.value;
  const on = el?.parentElement.querySelector('[data-scene][aria-pressed="true"]');
  if (!el || !on || !motion()?.travel) return;
  if (instant && el.dataset.prMotionState === 'running') { stale = true; return; }
  if (!instant) stale = false;
  motion().travel(el, on, { instant }).then(() => {
    if (stale && el.dataset.prMotionState !== 'running') { stale = false; placeScene(true); }
  }, () => {});
}
async function chooseScene(key) {
  scene.value = key;
  await nextTick();
  placeScene(false);
  motion().play(document.getElementById(`scene-${key}`), 'frost');
  announce(`${SCENES[key]} preview selected.`);
}
function toggleWidth() {
  narrow.value = !narrow.value;
  announce(narrow.value ? 'Canvas constrained to a narrow layout.' : 'Full-width canvas restored.');
}

/* What Inspect says about each specimen. */
const DESCRIPTIONS = {
  content: { title: 'Haze content surface', body: 'Reading surfaces use an 80% fill with a 1.95px feather on the background layer only. Text and focus stay crisp, with at least 12px of reading inset. The underlying material contributes color; opaque accessibility fallback remains available.', classes: '.pr-haze' },
  shape: { title: 'A recognizable shape language', body: 'Ordinary content uses a consistent soft radius. Authored or directional content can use one tighter corner, inherited from the original asymmetric messages. Keep that corner meaningful and mirror it for right-to-left interfaces.', classes: '.pr-bubble / .pr-bubble.own' },
  acrylic: { title: 'Frost support', body: 'The surrounding pane is translucent: tint, backdrop blur, saturation and a small amount of grain. The reading fill blends at 80%, with crisp text and protected input controls. Prismata uses this material selectively for support, never as a filter over every paragraph.', classes: '.pr-frost + .pr-well' },
  button: { title: 'Primary and secondary actions', body: 'The one primary action uses the paired brand foreground and background. A secondary action, from Prismata 3.1, is an opaque fill in the palette’s secondary colour with its own tested ink, for an action of lower rank beside the primary. An ordinary action is a plain button. Every action retains its name, visible keyboard focus, a 44px minimum height and explicit disabled behavior. Brand color alone does not signal a destructive action.', classes: '.pr-button.primary / .pr-button.secondary / .pr-button' },
};
function inspect(kind) {
  const spec = DESCRIPTIONS[kind];
  stage.show({ title: spec.title, content: spec.body, code: spec.classes });
}
const openDecision = () => stage.show({ title: 'A quiet place to decide.', content: 'Consequential choices use an 80% content fill with a feathered perimeter above Mirage. This working native HTML dialog contains focus, closes with Escape and returns focus to the trigger. No service action is performed.' });
const openMirage = () => stage.show({ title: 'Mirage gives a decision room.', content: 'Mirage blends the real colors beneath it through broad diffusion and increased saturation, then adds a dark veil. This Haze dialog stays crisp and owns focus. Close or press Escape to return.' });
function inspectExport() {
  const css = exported(() => library().exportCSS(prefs.value));
  if (css !== null) stage.show({ title: 'Your exported theme', content: 'Resolved light and dark CSS variables for the current configuration.', code: css });
}

/* Studies. `active` is unset until the reader touches the switch: Plastic's
   resting state is the stylesheet's, not an attribute's. */
const active = ref(null);
function setWindow(on) {
  active.value = on;
  announce(on ? 'Plastic contextual tint restored.' : 'Plastic neutral inactive fallback shown.');
}
const mirage = ref(true);
function compareMirage(on) {
  mirage.value = on;
  announce(on ? 'Mirage chromatic diffusion shown.' : 'Underlying artwork shown without Mirage.');
}

const nameField = ref(null);
function rename() {
  const field = nameField.value;
  const name = field.value.trim();
  if (!name) {
    field.setCustomValidity('Enter a name with at least one visible character.');
    field.reportValidity();
    return;
  }
  field.setCustomValidity('');
  productName.value = name;
  announce(`Preview product renamed to ${name}.`);
}

function download(filename, content, type) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  announce(`${filename} download created.`);
}
/* The library's exports name the palette they were made from, and in 3.1.0
   they look that name up among the authored palettes: a generated palette has
   no entry there and the export throws. Until the library accepts one, say
   so; a button that does nothing reads as broken. */
function exported(make) {
  try {
    return make();
  } catch {
    const said = 'This version of the library cannot export a generated palette. Choose one of the six to export.';
    saved.value = false;
    announce(said);
    stage.show({ title: 'Export unavailable', content: said });
    return null;
  }
}
function exportCss() {
  const css = exported(() => library().exportCSS(prefs.value));
  if (css !== null) download('prismata-theme.css', css, 'text/css');
}
function exportJson() {
  const theme = exported(() => library().exportJSON(prefs.value));
  if (theme !== null) download('prismata-theme.json', `${JSON.stringify(theme, null, 2)}\n`, 'application/json');
}

const editor = ref(null);
let stopEditor = null;
let reducedMotion = null;

onMounted(() => {
  /* What this page alone derives from the preferences. */
  watchEffect(() => {
    document.documentElement.dataset.mode = mode.value;
    document.body.classList.toggle('compact', prefs.value.density === 'compact');
    if (fontField.value) fontField.value.value = prefs.value.font;
    if (styleField.value) styleField.value.value = prefs.value.atmosphereStyle ?? atmosphereStyles[0];
  });
  watch(() => prefs.value.reduceMotion, () => { if (motion()?.reduced()) motion().stopAll(); }, { immediate: true });
  watch(() => prefs.value.reduced, applyFidelity);
  reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  reducedMotion.addEventListener('change', reapplyPreferences);

  if (pill.value) {
    addEventListener('load', () => placeScene(true));
    document.fonts?.ready.then(() => placeScene(true));
    if (window.ResizeObserver) {
      resize = new ResizeObserver(() => placeScene(true));
      resize.observe(pill.value.parentElement);
    }
  }
  stopEditor = startEditor(editor.value);
});
onBeforeUnmount(() => {
  reducedMotion?.removeEventListener('change', reapplyPreferences);
  resize?.disconnect();
  stopEditor?.();
  stopFidelity?.();
});
</script>

<template>
<section aria-labelledby="title" class="hero"><h1 id="title">Plastic. Frost.<br/>Resin.</h1><p>Prismata’s identity is its material hierarchy.<br/>It has an opaque foundation, a translucent middle layer, and floating glass above it. Every product shares this language.</p></section>
<section aria-label="Interactive Prismata playground" class="workbench" id="playground">
<div class="stage-wrap" id="stage-wrap" :class="{ narrow }"><div class="stage-bar"><span><strong>Live canvas</strong> <span aria-hidden="true">/</span> <span id="scene-label">{{ SCENES[scene] }}</span></span><div class="stage-actions"><button class="tiny-button" id="width-toggle" type="button" :aria-pressed="String(narrow)" @click="toggleWidth">{{ narrow ? 'Full width' : 'Narrow view' }}<span aria-hidden="true" class="pr-indicator" data-kind="selection"></span></button><span class="version pr-tag pr-resin-haze">Prismata {{ version }}</span></div></div>
<div class="stage pr-plastic" id="stage"><div class="scene-head"><div class="product-title"><span aria-hidden="true" class="app-icon"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><use href="vendor/@prismata/core/assets/icons.svg#layers"></use></svg></span><span id="product-name">{{ productName }}</span></div><div aria-label="Fictional collaborators" class="avatar-stack"><span class="avatar">AL</span><span class="avatar second">MK</span><span class="avatar">+2</span></div></div>
<div class="scene pr-frost scene-panel" id="scene-workspace" :hidden="scene !== 'workspace'"><p class="scene-eyebrow" :hidden="!introduction">A space for what comes next</p><h2 class="scene-title">Your ideas, taking shape.</h2><div class="feature-card"><div class="feature-copy"><h3>A little light.<br/>A different perspective.</h3><p>Familiar surfaces. A personality all your own.</p></div><div aria-hidden="true" class="optical-art"><i></i><i></i><i></i></div></div><div class="section-line"><strong>On your desk</strong><p>Surface specimens</p></div><div class="specimen-cards"><button class="project-card pr-haze" data-inspect="content" type="button" @click="inspect('content')"><span aria-hidden="true" class="card-glyph"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><use href="vendor/@prismata/core/assets/icons.svg#document"></use></svg></span><h4>Collected thoughts</h4><p>Softly blended, easy to read</p></button><button class="project-card pr-haze" data-inspect="shape" type="button" @click="inspect('shape')"><span aria-hidden="true" class="card-glyph alt"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><use href="vendor/@prismata/core/assets/icons.svg#directions"></use></svg></span><h4>New directions</h4><p>A distinctive shape language</p></button></div></div>
<div class="scene conversation pr-frost scene-panel" id="scene-conversation" :hidden="scene !== 'conversation'"><p class="scene-eyebrow" :hidden="!introduction">A familiar corner of the internet</p><h2 class="scene-title">Good company.</h2><div class="message"><span aria-hidden="true" class="avatar">AL</span><div class="message-body"><div class="message-meta"><strong>Alex</strong>12:42</div><div class="pr-bubble"><p>Every app can have its own personality and still feel like it belongs.</p></div></div></div><div class="message own"><span aria-hidden="true" class="avatar second">MK</span><div class="message-body"><div class="message-meta"><strong>Mika</strong>12:44</div><div class="pr-bubble own"><p><strong>That’s the idea.</strong></p><p>The same light, seen through a different color.</p></div></div></div><div class="composer pr-well"><div class="reading-well pr-content-fill"><span>Soft reading surfaces. Visible frost.</span><button class="tiny-button" data-inspect="acrylic" type="button" @click="inspect('acrylic')">Inspect</button></div></div></div>
<div class="scene pr-frost scene-panel" id="scene-library" :hidden="scene !== 'library'"><p class="scene-eyebrow" :hidden="!introduction">Make room for inspiration</p><h2 class="scene-title">A collection of possibilities.</h2><div class="library-grid"><article class="library-item pr-haze"><div aria-hidden="true" class="cover"></div><div class="library-caption"><h4>Light studies</h4><p>Expressive color, protected text</p></div></article><article class="library-item pr-haze"><div aria-hidden="true" class="cover alternate"></div><div class="library-caption"><h4>Quiet geometry</h4><p>Shared form, individual character</p></div></article></div><div class="composer pr-well"><div class="reading-well pr-content-fill">Artwork can be bold. Reading surfaces stay calm.</div></div></div>
<div class="dock-position"><nav aria-label="Preview scenes" class="pr-dock pr-resin"><div class="pr-dock-inner pr-stone"><span ref="pill" aria-hidden="true" class="pr-indicator pill"></span><button :aria-pressed="String(scene === 'workspace')" data-scene="workspace" type="button" @click="chooseScene('workspace')"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><use href="vendor/@prismata/core/assets/icons.svg#workspace"></use></svg>Workspace<span aria-hidden="true" class="pr-indicator" data-kind="selection"></span></button><button :aria-pressed="String(scene === 'conversation')" data-scene="conversation" type="button" @click="chooseScene('conversation')"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><use href="vendor/@prismata/core/assets/icons.svg#conversation"></use></svg>Conversation<span aria-hidden="true" class="pr-indicator" data-kind="selection"></span></button><button :aria-pressed="String(scene === 'library')" data-scene="library" type="button" @click="chooseScene('library')"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><use href="vendor/@prismata/core/assets/icons.svg#library"></use></svg>Library<span aria-hidden="true" class="pr-indicator" data-kind="selection"></span></button></div></nav></div></div>
<ol aria-label="Prismata material order, back to front" class="layer-key"><li><b>Plastic</b><span>Foundation</span></li><li><b>Frost</b><span>Intermediate surface</span></li><li><b>Resin</b><span>Floating controls</span></li></ol><p class="stage-note">These are local design scenes, with fictional content. Switch views and inspect the cards; no product service is connected.</p><div aria-label="Current theme details" class="metrics-strip"><span><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><use href="vendor/@prismata/core/assets/icons.svg#check"></use></svg><b id="contrast-metric">{{ contrast }}</b> body contrast</span><span><b id="rhythm-metric">{{ rhythm }}</b> reading rhythm</span><span><b>6</b> named materials</span><span><b id="effects-metric">{{ prefs.reduced ? 'Opaque' : 'Full' }}</b> effects</span></div></div>
<aside aria-labelledby="inspector-title" class="inspector"><div class="inspector-header"><h2 id="inspector-title">Make it yours</h2><button class="tiny-button" id="reset" type="button" @click="reset">Reset</button></div><div class="inspector-body"><p class="stage-note">Recommended: atmosphere 90%, Frost base tint 35%, elevation 125%, radius 28px. Reset applies these defaults.</p><fieldset class="control-group palette-group"><legend>Product palette</legend><div class="palette-picker" id="palette-picker"><button v-for="p in palettes" :key="p.key" type="button" class="swatch" :style="{ '--swatch': p.seed }" :data-palette="p.key" :aria-label="`${p.name} palette`" :title="p.name" :aria-pressed="String(prefs.palette === p.key)" @click="choosePalette(p)"><span class="pr-indicator" data-kind="selection" aria-hidden="true"></span></button></div><div class="palette-caption"><strong id="palette-name">{{ paletteName }}</strong><span id="palette-hex">{{ paletteSeed }}</span></div><label class="control-label brand-label" for="brand-colour">Brand colour</label><div class="brand-line"><span class="pr-field-shell"><input id="brand-colour" ref="brandField" class="pr-input" type="text" dir="ltr" autocomplete="off" spellcheck="false" maxlength="7" placeholder="#2758E8" aria-describedby="brand-status" :aria-invalid="brandInvalid ? 'true' : undefined" @input="brandInvalid = false" @keydown.enter.prevent="generate"><span aria-hidden="true" class="pr-indicator" data-kind="field"></span></span><button class="tiny-button" type="button" @click="generate">Generate</button></div><p id="brand-status" class="stage-note" role="status">{{ brandStatus }}</p></fieldset><fieldset class="control-group"><legend>Appearance</legend><div class="segmented" id="mode-control"><button :aria-pressed="String(prefs.mode === 'light')" data-mode="light" type="button" @click="change({ mode: 'light' }, 'Light appearance selected.')">Light<span aria-hidden="true" class="pr-indicator" data-kind="selection"></span></button><button :aria-pressed="String(prefs.mode === 'dark')" data-mode="dark" type="button" @click="change({ mode: 'dark' }, 'Dark appearance selected.')">Dark<span aria-hidden="true" class="pr-indicator" data-kind="selection"></span></button><button :aria-pressed="String(prefs.mode === 'system')" data-mode="system" type="button" @click="change({ mode: 'system' }, 'Auto appearance selected.')">Auto<span aria-hidden="true" class="pr-indicator" data-kind="selection"></span></button></div></fieldset><label class="toggle-line control-group" for="atmosphere-style">Atmosphere style<span class="pr-field-shell"><select id="atmosphere-style" ref="styleField" @change="chooseStyle($event.target.value)"><option v-for="name in atmosphereStyles" :key="name" :value="name">{{ capital(name) }}</option></select><span aria-hidden="true" class="pr-indicator" data-kind="field"></span></span></label><div class="control-group"><div class="range-set"><label class="range-label" for="atmosphere">Color atmosphere <output for="atmosphere" id="atmosphere-value">{{ prefs.atmosphere }}%</output></label><input class="range-control" id="atmosphere" max="90" min="15" step="5" type="range" v-range :value="prefs.atmosphere" @input="change({ atmosphere: Number($event.target.value) })"/></div><div class="range-set"><label class="range-label" for="translucency">Frost base tint <output for="translucency" id="translucency-value">{{ prefs.translucency }}%</output></label><input class="range-control" id="translucency" max="85" min="35" step="1" type="range" v-range :value="prefs.translucency" :disabled="prefs.reduced" @input="change({ translucency: Number($event.target.value) })"/></div><div class="range-set"><label class="range-label" for="elevation">Elevation <output for="elevation" id="elevation-value">{{ prefs.elevation }}%</output></label><input class="range-control" id="elevation" max="150" min="60" step="5" type="range" v-range :value="prefs.elevation" @input="change({ elevation: Number($event.target.value) })"/></div><div class="range-set"><label class="range-label" for="radius">Corner radius <output for="radius" id="radius-value">{{ prefs.radius }}px</output></label><input class="range-control" id="radius" max="28" min="14" step="1" type="range" v-range :value="prefs.radius" @input="change({ radius: Number($event.target.value) })"/></div></div><fieldset class="control-group"><legend>Content density</legend><div class="segmented" id="density-control"><button :aria-pressed="String(prefs.density === 'comfortable')" data-density="comfortable" type="button" @click="change({ density: 'comfortable' }, 'Comfortable density selected.')">Comfortable<span aria-hidden="true" class="pr-indicator" data-kind="selection"></span></button><button :aria-pressed="String(prefs.density === 'compact')" data-density="compact" type="button" @click="change({ density: 'compact' }, 'Compact density selected.')">Compact<span aria-hidden="true" class="pr-indicator" data-kind="selection"></span></button></div></fieldset><fieldset class="control-group"><legend>Canvas fidelity</legend><div id="fidelity-control" class="segmented"><button v-for="tier in fidelityTiers" :key="tier" :aria-pressed="String(fidelity === tier)" :data-fidelity="tier" type="button" @click="chooseFidelity(tier)">{{ capital(tier) }}<span aria-hidden="true" class="pr-indicator" data-kind="selection"></span></button></div><p id="fidelity-note" class="stage-note">{{ fidelityNote }}</p></fieldset><label class="toggle-line control-group" for="font">Typeface<span class="pr-field-shell"><select id="font" ref="fontField" @change="change({ font: $event.target.value }, 'Typeface updated.')"><option value="manrope">Manrope</option><option value="system">System UI</option></select><span aria-hidden="true" class="pr-indicator" data-kind="field"></span></span></label><div class="range-set"><label class="range-label" for="motion-speed-site">Animation speed <output id="motion-speed-site-value">{{ prefs.motionSpeed }}×</output></label><input class="range-control" id="motion-speed-site" max="2" min="0.25" step="0.25" type="range" v-range :value="prefs.motionSpeed" @input="changeSpeed"/></div><label class="check-line"><input id="reduce-motion" type="checkbox" :checked="prefs.reduceMotion" @change="change({ reduceMotion: $event.target.checked }, 'Motion preference updated.')"/> Reduce motion</label><label class="toggle-line control-group" for="reduced">Reduce transparency<input id="reduced" type="checkbox" :checked="prefs.reduced" @change="change({ reduced: $event.target.checked }, $event.target.checked ? 'Opaque surfaces enabled.' : 'Translucent surfaces enabled.')"/></label><div class="export-controls"><button class="pr-button primary" id="export-css" type="button" @click="exportCss">Export CSS</button><button class="pr-button" id="export-json" type="button" @click="exportJson">Export JSON</button></div><p class="saved-line" id="preference-status">{{ status }}</p></div></aside></section>
<section class="section" id="palettes"><div class="section-heading"><div><h2>Give every product its own light.</h2><p>There are five more expressive identities, plus the original Harbor. The entire palette changes together, and the functional statuses stay independent.</p></div><a class="section-link" href="docs/colors.html#status">Color specification</a></div><div class="theme-overview" id="theme-overview"><button v-for="p in palettes" :key="p.key" type="button" class="palette-card" :data-palette="p.key" :aria-label="`Use ${p.name} palette`" :aria-pressed="String(prefs.palette === p.key)" :style="{ '--seed': p.seed, '--pair': p.companion }" @click="choosePalette(p)"><div class="palette-art" aria-hidden="true"></div><strong>{{ p.name }}</strong><small>{{ p.seed }}</small><span class="pr-indicator" data-kind="selection" aria-hidden="true"></span></button></div></section>
<section class="section" id="foundations"><div class="section-heading"><div><h2>Six materials. One clear hierarchy.</h2><p>Plastic stays opaque and subtly contextual. Frost diffuses what lies below it. Resin stays clearer, with a defined illuminated contour.</p></div><a class="section-link" href="docs/materials.html#resin-never-contains-resin">Material specification</a></div><div class="mica-study-block"><div class="mica-study-heading"><div><h3>Plastic sets the foundation.</h3><p>Plastic is opaque and subtly tinted. It is never a live view through the window.</p></div><label class="toggle-line" for="mica-active">Active window <input checked="" id="mica-active" type="checkbox" @change="setWindow($event.target.checked)"/></label></div><div aria-label="Plastic window activation study" class="mica-study"><div aria-hidden="true" class="mica-context-art"></div><div class="mica-window pr-plastic" id="mica-window" :data-window-active="active === null ? undefined : String(active)"><div class="mica-window-header"><span aria-hidden="true" class="mica-window-dots">● ● ●</span><strong id="mica-window-state">{{ active === false ? 'Inactive · neutral foundation' : 'Active window' }}</strong></div><div class="mica-window-content pr-haze"><h4>A foundation, not a filter.</h4><p>The backdrop contributes a faint impression of color. Shapes and detail do not pass through this opaque surface.</p></div></div><span class="mica-study-caption">Illustrated context outside the window</span></div><p class="stage-note">This browser study uses the product palette as a stand-in for an authorized contextual tint. It does not sample your desktop. The switch demonstrates the inactive neutral fallback.</p></div>
<div aria-label="Material study controls" class="study-controls"><div class="segmented"><button aria-label="Light material appearance" :aria-pressed="String(mode === 'light')" data-material-mode="light" type="button" @click="change({ mode: 'light' }, 'light material appearance selected.')">Light<span aria-hidden="true" class="pr-indicator" data-kind="selection"></span></button><button aria-label="Dark material appearance" :aria-pressed="String(mode === 'dark')" data-material-mode="dark" type="button" @click="change({ mode: 'dark' }, 'dark material appearance selected.')">Dark<span aria-hidden="true" class="pr-indicator" data-kind="selection"></span></button></div><label class="study-range" for="study-tint">Study Frost base tint <output for="study-tint" id="study-tint-value">{{ prefs.translucency }}%</output><input class="range-control" id="study-tint" max="85" min="35" step="1" type="range" v-range :value="prefs.translucency" :disabled="prefs.reduced" @input="change({ translucency: Number($event.target.value) })"/></label><label class="toggle-line" for="study-opaque">Opaque fallback <input id="study-opaque" type="checkbox" :checked="prefs.reduced" @change="change({ reduced: $event.target.checked }, $event.target.checked ? 'Opaque fallback enabled.' : 'Layered materials restored.')"/></label></div>
<div aria-label="Layered Frost material study" class="acrylic-study pr-plastic">
<div aria-hidden="true" class="study-backdrop"><i></i><i></i><i></i><i></i></div>
<div class="study-note"><strong>Plastic</strong><span>Opaque contextual foundation</span></div>
<div class="study-pane pr-frost"><div class="study-pane-label pr-resin-haze"><strong>Frost</strong><span>40px diffusion · tinted frost · fine grain</span></div><div class="study-floating pr-resin"><div class="pr-dock-inner pr-stone"><span>Resin</span><span aria-hidden="true"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><use href="vendor/@prismata/core/assets/icons.svg#sparkle"></use></svg></span></div></div></div>
</div><p class="stage-note">Illustrated artwork sits on the opaque Plastic foundation to make diffusion visible. Frost softens the artwork; Resin floats above with a sharper rim. Adjust Frost base tint and appearance in the playground to compare. Resin uses a fixed 20% fill; opaque fallback uses solid surfaces.</p>
<section aria-label="Feathered content over Resin" class="content-study" id="content-blending"><div class="content-study-glass pr-resin"><article class="content-study-card pr-haze"><h3>Part of the same material world.</h3><p>80% content fill, softly feathered edges, and crisp text. Color carries through from the Resin beneath it.</p></article></div></section>
<p class="stage-note">Plastic → Frost → Resin defines the main stack. Haze carries readable content, Stone protects labels, and Mirage dims the scene behind a modal.</p><div class="materials"><article class="material-card"><div class="material-scene"><div class="material-sample foundation"><span class="protected pr-stone">Plastic foundation</span></div></div><div class="material-info"><h3>The atmosphere</h3><p>A fully opaque base, infused with color. It grounds the product and does not reveal the desktop.</p></div></article><article class="material-card"><div class="material-scene"><div class="material-sample pr-frost"><span class="protected pr-stone">Frost middle layer</span></div></div><div class="material-info"><h3>The intermediate layer</h3><p>Visible frost, controlled tint and fine grain. The intermediate surface holds protected content wells.</p></div></article><article class="material-card"><div class="material-scene"><div class="material-sample pr-resin"><span class="protected pr-stone">Resin controls</span></div></div><div class="material-info"><h3>Above the content</h3><p>A defined rim and deeper shadow. One floating control plane, with protected, readable labels.</p></div></article></div></section>
<section class="section" id="supporting-materials"><div class="section-heading"><div><h2>Haze, Stone, Mirage.</h2><p>Three named materials for content, labels, and modal separation.</p></div><a class="section-link" href="docs/materials.html#haze-integrated-reading-surfaces">Supporting materials</a></div><div class="component-grid"><article class="component-box pr-haze"><h3>Haze · content fill</h3><p>80% fill with a 1.95px feather. The underlying material contributes color; text remains crisp.</p></article><article class="component-box pr-haze"><h3>Stone · label backing</h3><div class="study-floating pr-resin"><div class="pr-dock-inner pr-stone"><span>Stone on Resin</span><span aria-hidden="true"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><use href="vendor/@prismata/core/assets/icons.svg#sparkle"></use></svg></span></div></div><p>55% light / 60% dark fill, with the same 1.95px feather as Haze.</p></article><article class="component-box pr-haze"><h3>Mirage · modal scrim</h3><p>Colors underneath merge into a dark chromatic blur, keeping the modal distinct.</p><div aria-label="Mirage chromatic diffusion study" class="mirage-study"><div aria-hidden="true" class="mirage-art"></div><div aria-hidden="true" class="pr-mirage" id="mirage-study-layer" :hidden="!mirage"></div><span class="mirage-study-caption">Colors from the scene beneath</span></div><label class="check-line"><input checked="" id="mirage-compare" type="checkbox" @change="compareMirage($event.target.checked)"/> Show Mirage over the artwork</label><button class="pr-button primary" id="open-mirage" type="button" @click="openMirage">Preview Mirage</button></article></div></section><section class="section" id="material-variants"><div class="section-heading"><div><h2>One material, many jobs.</h2><p>A surface takes a variant when a component needs one: a card, a row, a docked bar, a resize handle. Each says only what differs from its surface, and keeps the surface’s fallbacks for opaque effects, reduced transparency and forced colours.</p></div><a class="section-link" href="docs/components.html#every-component-names-its-surface">Material variants</a></div><div class="variant-grid"><article class="variant-study"><h3>Haze</h3><p>Reading surfaces.</p><div class="variant-scene"><div class="variant-specimen pr-haze inset" data-variant="haze-inset"><code>.pr-haze.inset</code><span>A card: the fill stops 8px inside, with no shadow under it.</span></div><div class="variant-specimen pr-haze flush" data-variant="haze-flush"><code>.pr-haze.flush</code><span>A tile: the fill reaches its own edge.</span></div><div class="variant-specimen pr-haze flat" data-variant="haze-flat"><code>.pr-haze.flat</code><span>A row: the fill on the element, no feather.</span></div><div class="variant-specimen pr-haze flat sunken" data-variant="haze-flat-sunken"><code>.flat.sunken</code><span>A placeholder: the alternate surface where translucency gives way.</span></div><div class="variant-specimen pr-haze raised" data-variant="haze-raised"><code>.pr-haze.raised</code><span>Opens over everything: the float shadow under the fill.</span></div></div></article><article class="variant-study"><h3>Frost</h3><p>Panes and transient panels.</p><div class="variant-scene"><div class="variant-specimen pr-frost pane" data-variant="frost-pane"><code>.pr-frost.pane</code><span>A pane beside content, at the content radius.</span></div><div class="variant-specimen pr-frost flat" data-variant="frost-flat"><code>.pr-frost.flat</code><span>No grain, behind a long column of rows.</span></div><div class="variant-specimen pr-frost docked flat" data-variant="frost-docked"><code>.docked</code><span>Docked to an edge: no rim, radius or shadow.</span></div><div class="variant-specimen pr-frost sheet flat" data-variant="frost-sheet"><code>.sheet</code><span>Slides over content: the edge, the float shadow.</span></div><div class="variant-specimen pr-frost reading" data-variant="frost-reading"><code>.pr-frost.reading</code><span>Read in place: a Haze fill inside the Frost.</span></div></div></article><article class="variant-study"><h3>Resin and choice</h3><p>Marks, handles, boxes and fields.</p><div class="variant-scene"><div class="variant-specimen pr-resin flat" data-variant="resin-flat"><code>.pr-resin.flat</code><span>A mark, not a control: no sheen.</span></div><div class="variant-split"><div class="variant-specimen pr-haze flush"><code>.pr-resin.divider</code><span>The handle between two regions.</span></div><div aria-hidden="true" class="variant-divider pr-resin divider" data-variant="resin-divider"></div><div aria-hidden="true" class="variant-region pr-haze flush"></div></div><div class="variant-specimen variant-choices"><code>.pr-choice</code><span>The native box on any element; <code>.outline</code> and <code>.radio</code>.</span><div class="variant-choice-row" aria-hidden="true"><span class="pr-choice" data-variant="choice"></span><span class="pr-choice outline" data-variant="choice-outline"></span><span class="pr-choice radio" data-variant="choice-radio"></span><span class="pr-choice variant-track" data-variant="choice-track"></span></div></div><label class="variant-specimen variant-field"><code>.pr-field-shell.block</code><span>A field that fills its row.</span><span class="pr-field-shell block" data-variant="field-block"><input class="pr-input" type="text" value="Fills the row" aria-label="Example field"/></span></label></div></article></div></section><section class="section" id="components"><div class="section-heading"><div><h2>Character in the small things.</h2><p>These are real local interactions, with consistent geometry and purposeful states. They are a starting set of framework-independent web primitives.</p></div><a class="section-link" href="docs/components.html#selection">Component contracts</a></div><div class="component-grid"><article class="component-box pr-haze"><h3>Actions &amp; focus</h3><div class="sample-row"><button class="pr-button primary" id="open-dialog" type="button" @click="openDecision">Open dialog</button><button class="pr-button" data-inspect="button" type="button" @click="inspect('button')">Inspect button</button><button class="pr-button secondary" type="button" @click="inspect('button')">Secondary</button><button class="pr-button quiet" disabled="" type="button">Unavailable</button></div><p>A clear hierarchy, targets of at least 44px, and a visible focus ring on every interactive element.</p></article><article class="component-box pr-haze"><h3>Meaning, beyond color</h3><div class="feedback-grid"><span class="pr-status" data-status="success"><span aria-hidden="true"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><use href="vendor/@prismata/core/assets/icons.svg#check"></use></svg></span>Ready</span><span class="pr-status" data-status="attention"><span aria-hidden="true"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><use href="vendor/@prismata/core/assets/icons.svg#attention"></use></svg></span>Review needed</span><span class="pr-status" data-status="danger"><span aria-hidden="true"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><use href="vendor/@prismata/core/assets/icons.svg#alert"></use></svg></span>Action blocked</span><span class="pr-status" data-status="info"><span aria-hidden="true"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><use href="vendor/@prismata/core/assets/icons.svg#info"></use></svg></span>Information</span></div><p>Brand palettes never redefine status colors. Text and symbols carry the meaning in every palette.</p></article><article class="component-box pr-haze"><h3>Inputs &amp; preferences</h3><form id="name-form" @submit.prevent="rename"><div class="field-demo"><label for="demo-name">Preview product name<span class="pr-field-shell"><input aria-describedby="name-help" class="pr-input" id="demo-name" maxlength="30" required="" type="text" value="Studio" ref="nameField" @input="$event.target.setCustomValidity('')"/><span aria-hidden="true" class="pr-indicator" data-kind="field"></span></span></label><button class="pr-button" type="submit">Apply name</button></div><p id="name-help">Renames only the product label in this local preview.</p></form><label class="check-line"><input checked="" id="helper-toggle" type="checkbox" @change="introduction = $event.target.checked"/> Show the preview introduction</label></article><article class="component-box pr-haze"><h3>A recognizable silhouette</h3><div class="pr-bubble own">Soft corners, one intentional cut. A small detail that stays familiar across products.</div><p>Use asymmetry for authored or directional content. Mirror directional corners for right-to-left interfaces.</p></article></div></section>
<section class="section" id="media-and-text"><div class="section-heading"><div><h2>Pictures, sound and words.</h2><p>The media stage with its Resin transport and a caption on Stone, the audio card on Haze, and the editor, which writes in the same reading vocabulary that a published page reads in.</p></div><a class="section-link" href="docs/components.html#specimen-media-stage">Media and text recipes</a></div><div class="media-text-grid"><div class="media-text-column"><div class="pr-media playground-stage" style="--pr-media-aspect: 16 / 9" role="img" aria-label="Media stage specimen: a still with a caption above the transport"><div aria-hidden="true" class="stage-still"></div><div class="pr-media-caption"><span>The harbour lights come on one by one.</span></div><div class="pr-media-bar"><div class="pr-resin transport" aria-hidden="true"><span class="transport-glyph"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/></svg></span><span class="time">0:42</span><span class="transport-track"><span></span></span><span class="time">2:15</span><span class="transport-glyph"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"/></svg></span><span class="transport-glyph"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><rect width="18" height="14" x="3" y="5" rx="2" ry="2"/><path d="M7 15h4M15 15h2M7 11h2M13 11h4"/></svg></span><span class="transport-glyph"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M11 10.27 7 3.34"/><path d="m11 13.73-4 6.93"/><path d="M12 22v-2"/><path d="M12 2v2"/><path d="M14 12h8"/><path d="m17 20.66-1-1.73"/><path d="m17 3.34-1 1.73"/><path d="M2 12h2"/><path d="m20.66 17-1.73-1"/><path d="m20.66 7-1.73 1"/><path d="m3.34 17 1.73-1"/><path d="m3.34 7 1.73 1"/><circle cx="12" cy="12" r="2"/><circle cx="12" cy="12" r="8"/></svg></span></div></div></div><div class="pr-haze pr-media audio" role="img" aria-label="Audio card specimen: an episode title over the transport"><div><p class="audio-title">Episode 4: The long way round</p><p class="audio-subtitle">Harbour stories</p></div><div class="pr-media-bar"><div class="pr-resin transport" aria-hidden="true"><span class="transport-glyph"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/></svg></span><span class="time">0:00</span><span class="transport-track"><span style="inline-size: 0%"></span></span><span class="time">31:08</span></div></div></div><p class="stage-note">The stage and the audio card are specimens of the recipes with no media loaded, so their controls are drawn and not connected.</p></div><div class="media-text-column"><div class="pr-field-shell playground-editor" ref="editor" v-once><div class="pr-editor-toolbar" role="toolbar" aria-label="Formatting" aria-controls="playground-editor-text"><button type="button" class="pr-bare" data-format="bold" aria-label="Bold" aria-pressed="false"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8"/></svg></button><button type="button" class="pr-bare" data-format="italic" aria-label="Italic" aria-pressed="false"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><line x1="19" x2="10" y1="4" y2="4"/><line x1="14" x2="5" y1="20" y2="20"/><line x1="15" x2="9" y1="4" y2="20"/></svg></button><button type="button" class="pr-bare" data-format="underline" aria-label="Underline" aria-pressed="false"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M6 4v6a6 6 0 0 0 12 0V4"/><line x1="4" x2="20" y1="20" y2="20"/></svg></button><span role="separator" aria-orientation="vertical"></span><button type="button" class="pr-bare" data-format="insertUnorderedList" aria-label="Bulleted list" aria-pressed="false"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M3 5h.01"/><path d="M3 12h.01"/><path d="M3 19h.01"/><path d="M8 5h13"/><path d="M8 12h13"/><path d="M8 19h13"/></svg></button></div><div class="pr-editor" id="playground-editor-text" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Editor"><h3>Before the meeting</h3><ul class="checklist"><li><label><input type="checkbox" checked aria-label="Send the minutes"></label><p>Send the minutes</p></li><li><label><input type="checkbox" aria-label="Confirm the venue"></label><p>Confirm the venue</p></li></ul><p>The <strong>pilot boat</strong> budget is <u>under review</u>, and the depth at low tide is <del>3.9 m</del> <ins>4.2 m</ins>. Select some words to format them.</p><blockquote><p>A harbour is only as good as the water in it.</p></blockquote></div><div class="pr-frost bar selection-bar" role="toolbar" aria-label="Selection formatting" hidden><button type="button" class="pr-bare" data-format="bold" aria-label="Bold" aria-pressed="false"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8"/></svg></button><button type="button" class="pr-bare" data-format="italic" aria-label="Italic" aria-pressed="false"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><line x1="19" x2="10" y1="4" y2="4"/><line x1="14" x2="5" y1="20" y2="20"/><line x1="15" x2="9" y1="4" y2="20"/></svg></button><button type="button" class="pr-bare" data-format="underline" aria-label="Underline" aria-pressed="false"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M6 4v6a6 6 0 0 0 12 0V4"/><line x1="4" x2="20" y1="20" y2="20"/></svg></button></div></div><p class="stage-note">The editor is real: type in it, and select words to bring up the selection toolbar on Frost. Nothing you write leaves this page.</p></div></div></section>
<section class="section" id="accessibility"><div class="section-heading"><div><h2>Expression without ambiguity.</h2><p>Color expresses personality and is never the only source of information. Accessibility is part of the system’s behavior.</p></div><a class="section-link" href="docs/accessibility.html#forced-colours">Accessibility contract</a></div><div class="principles"><article class="principle pr-haze"><h3>Current solid color pairs</h3><table class="audit-table"><thead><tr><th scope="col">Foreground / background</th><th scope="col">Contrast</th></tr></thead><tbody id="audit-body"><tr v-for="pair in audit" :key="pair.label"><th scope="row">{{ pair.label }}</th><td :class="{ 'good-result': pair.ratio >= pair.minimum }">{{ pair.ratio >= pair.minimum ? '✓ ' : 'Review: ' }}{{ pair.ratio.toFixed(2) }}:1</td></tr></tbody></table><p id="audit-note">Calculated from the current tokens. These checks do not certify an application’s WCAG conformance or every translucent composite.</p></article><article class="principle pr-haze"><h3>A bolder palette, with guardrails.</h3><ul><li>Expressive colors live in a separate brand namespace.</li><li>Content fills blend at 80%; text and input boundaries stay crisp.</li><li>Resin labels have a protected tint behind them.</li><li>Check marks mean validated or informational, never selected.</li><li>Selection is carried by label weight, so it never rests on hue alone.</li><li>Reduced transparency, reduced motion, and forced colors preserve the interface.</li></ul><p>WCAG does not reserve red, green, amber, or any other hue. It requires sufficient contrast and visible information beyond color. <a href="https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html">Read the W3C guidance.</a></p></article></div></section>
<section class="section" id="motion"><div class="section-heading"><div><h2>Quick to respond. Light to move.</h2><p>Explore six material signatures, 59 component recipes, working UI studies and adjustable playback.</p></div><a class="section-link" href="docs/motion.html#recipe-reference">Motion specification</a><a class="pr-button primary" href="motion.html">Explore motion</a></div></section><section class="section" id="adoption"><div class="section-heading"><div><h2>Take the language with you.</h2><p>Products share tokens and materials, and each keeps an individual identity. Prismata has no framework, network service, or host application dependency.</p></div><a class="section-link" href="docs/adoption.html">Integration guide</a></div><div class="code-layout"><article class="code-panel"><h3>Use the exported theme</h3><pre><code>&lt;link rel="stylesheet" href="prismata-theme.css"&gt;
&lt;link rel="stylesheet" href="vendor/@prismata/core/assets/prismata.css"&gt;
&lt;link rel="stylesheet" href="assets/controls.css?v=pill-focus-2"&gt;

&lt;section class="pr-plastic"&gt;
  &lt;section class="pr-frost"&gt;
    &lt;article class="pr-haze"&gt;
      Your product content
    &lt;/article&gt;
  &lt;/section&gt;
  &lt;nav class="pr-resin" aria-label="Product navigation"&gt;
    &lt;!-- Your product’s real navigation controls --&gt;
  &lt;/nav&gt;
&lt;/section&gt;</code></pre><p class="stage-note">Export CSS above to capture your current settings in both modes. Keep the bundled font and grain paths alongside the primitive stylesheet.</p><div class="download-links"><a class="pr-button" href="https://github.com/boomerbowser/prismata/releases/latest">Download the system</a><a class="pr-button quiet" download="" href="vendor/@prismata/core/tokens/prismata.json">All source tokens</a></div></article><article class="code-panel"><h3>Your current configuration</h3><pre aria-label="Current exported configuration" id="config-preview">{{ configuration }}</pre><p class="stage-note">Use the shared runtime for live preferences, or consume static CSS without JavaScript. A token export does not implement an application’s services.</p><button class="pr-button" id="inspect-export" type="button" @click="inspectExport">Inspect generated CSS</button></article></div></section>
<section class="section" id="specification"><div class="section-heading"><div><h2>The design system, documented.</h2><p>Portable specifications, implementation boundaries, and a preserved copy of the original source material.</p></div></div><div class="docs-grid"><a class="doc-link" href="docs/motion-components.html"><strong>Component motion suite</strong><p>59 recipes, Motion and GSAP integration, working examples and lifecycle contracts.</p></a><a class="doc-link" href="docs/motion.html"><strong>Motion &amp; transitions</strong><p>Timing, easing, material signatures, interruption and reduced motion.</p></a><a class="doc-link" href="docs/principles.html"><strong>Identity &amp; foundations</strong><p>Shared qualities, product freedom, typography and layout.</p></a><a class="doc-link" href="docs/colors.html"><strong>Color architecture</strong><p>Bold palettes, functional tokens and compositing rules.</p></a><a class="doc-link" href="docs/materials.html"><strong>Materials &amp; elevation</strong><p>Layer recipes, optical details and fallbacks.</p></a><a class="doc-link" href="docs/components.html"><strong>Components &amp; patterns</strong><p>Anatomy, behavior, states and implementation scope.</p></a><a class="doc-link" href="docs/accessibility.html"><strong>Accessibility &amp; testing</strong><p>Contrast, input, assistive technology and verification.</p></a><a class="doc-link" href="docs/adoption.html"><strong>Adoption &amp; governance</strong><p>Integration, exports, product adapters and versioning.</p></a></div></section>

</template>
