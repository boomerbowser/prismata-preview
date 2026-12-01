<script setup>
/* Live components: working local controls, with immediate state changes and
 * interruptible motion.
 *
 * State changes first and motion follows it: every handler here sets what the
 * control is, then plays the recipe for that change. An overlay that is
 * leaving stays in the document until its recipe has finished, and is hidden
 * only if nothing reopened it meanwhile; each one counts its own requests to
 * know. No network services, and no simulated completions.
 */
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { play, suite } from '../composables/suite.js';

const motion = () => window.PrismataMotion;
const el = (id) => document.getElementById(id);
const say = (text) => { suite.live = text; };

/* Actions and choice. */
const pinned = ref(false);
const detail = ref(true);
const reviewed = ref(false);
const size = ref(16);
/* No style at all until the reader sets one: the sample rests as the
   stylesheet sets it. */
const sample = reactive({ fontWeight: undefined, fontSize: undefined });
const sampleStyle = computed(() => (sample.fontWeight || sample.fontSize ? sample : undefined));
const thumb = ref(null);
function act(event) {
  play(event.currentTarget, 'press');
  say('Button activated.');
}
function pin(event) {
  pinned.value = !pinned.value;
  play(event.currentTarget, 'selection');
  say(pinned.value ? 'Specimen pinned locally.' : 'Specimen unpinned.');
}
function setDetail(on) {
  detail.value = on;
  play(thumb.value, on ? 'switch-on' : 'switch-off');
}
function review(on) {
  reviewed.value = on;
  play(el('suite-check-label'), on ? 'check' : 'check-off');
}
function setWeight(weight, input) {
  sample.fontWeight = weight === 'large' ? '800' : '400';
  play(input.parentElement, 'selection');
}
function setSize(value) {
  size.value = value;
  sample.fontSize = `${value}px`;
  play(el('suite-range-value'), 'slider-step', { once: true });
}

/* Forms and validation. `invalid` is unset until the form is first applied,
   so an untouched field claims neither state. */
const nameField = ref(null);
const invalid = ref(null);
const nameError = ref('');
const workspace = ref('Studio');
const formResult = ref('');
async function applyName() {
  const field = nameField.value;
  const name = field.value.trim();
  invalid.value = name.length < 3;
  if (invalid.value) {
    nameError.value = 'Enter at least three visible characters.';
    formResult.value = 'Workspace name was not changed.';
    await nextTick();
    field.focus();
    play(field, 'field-invalid');
    play(el('suite-name-error'), 'hint-in');
    return;
  }
  workspace.value = name;
  formResult.value = 'Local workspace name updated.';
  play(field, 'field-valid');
  play(el('suite-name-result'), 'highlight');
}
async function copyName(event) {
  const button = event.currentTarget;
  try {
    await navigator.clipboard.writeText(workspace.value);
    formResult.value = 'Workspace name copied.';
    play(button, 'copy-confirm');
  } catch {
    formResult.value = 'Clipboard access unavailable. Select the workspace name to copy it manually.';
  }
}

/* Tabs. Arrow keys, Home and End move and select, as a tablist's do. */
const TABS = ['overview', 'details', 'usage'];
const tab = ref('overview');
async function selectTab(key) {
  for (const name of TABS) motion().stop(el(`suite-panel-${name}`));
  tab.value = key;
  await nextTick();
  play(el(`suite-panel-${key}`), 'tab-in');
}
function onTabKey(event) {
  const at = TABS.indexOf(tab.value);
  const next = { ArrowRight: (at + 1) % TABS.length, ArrowLeft: (at + TABS.length - 1) % TABS.length, Home: 0, End: TABS.length - 1 }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  el(`suite-tab-${TABS[next]}`).focus();
  selectTab(TABS[next]);
}

/* Disclosure. */
const disclosure = reactive({ open: false, hidden: true, inert: false, request: 0 });
async function toggleDisclosure() {
  const request = ++disclosure.request;
  const opening = !disclosure.open;
  disclosure.open = opening;
  disclosure.inert = !opening;
  if (opening) disclosure.hidden = false;
  await nextTick();
  play(el('suite-chevron'), 'icon-turn');
  await play(el('suite-disclosure-body'), opening ? 'accordion-in' : 'accordion-out');
  if (request === disclosure.request) disclosure.hidden = !opening;
}

/* Tooltip: shown while the trigger is hovered or focused; Escape dismisses. */
const tipHidden = ref(true);
const tip = { request: 0, hover: false, focus: false };
async function setTip(show) {
  const request = ++tip.request;
  if (show) {
    tipHidden.value = false;
    await nextTick();
    await play(el('suite-tooltip'), 'tooltip-in');
  } else if (!tipHidden.value) {
    await play(el('suite-tooltip'), 'tooltip-out');
    if (request === tip.request) tipHidden.value = true;
  }
}
function hoverTip(on) {
  tip.hover = on;
  if (on) setTip(true); else if (!tip.focus) setTip(false);
}
function focusTip(on) {
  tip.focus = on;
  if (on) setTip(true); else if (!tip.hover) setTip(false);
}

/* Popover and menu: the same life, so one function drives both. Focus moves
   in on opening, and back to the trigger when the reader closes it. */
const pop = reactive({ open: false, hidden: true, inert: false, request: 0 });
const menu = reactive({ open: false, hidden: true, inert: false, request: 0 });
async function setOverlay(state, show, restore, { id, trigger, first, enter, leave }) {
  const request = ++state.request;
  state.open = show;
  if (show) {
    state.hidden = false;
    state.inert = false;
    await nextTick();
    first().focus();
    await play(el(id), enter);
  } else {
    if (restore) el(trigger).focus();
    state.inert = true;
    await play(el(id), leave);
    if (request === state.request) state.hidden = true;
  }
}
const setPop = (show, restore = false) => setOverlay(pop, show, restore, {
  id: 'suite-pop', trigger: 'suite-pop-trigger', first: () => el('suite-pop-close'), enter: 'popover-in', leave: 'popover-out',
});
const setMenu = (show, restore = false) => setOverlay(menu, show, restore, {
  id: 'suite-menu', trigger: 'suite-menu-trigger', first: () => el('suite-menu').querySelector('button'), enter: 'menu-in', leave: 'menu-out',
});
const density = ref('comfortable');
/* Unset until the reader chooses: the list's resting density is the stylesheet's. */
const chosenDensity = ref(null);
function chooseDensity(key, label) {
  density.value = key;
  chosenDensity.value = key;
  setMenu(false, true);
  say(`${label} list density selected.`);
}
function onMenuKey(event) {
  const items = [...el('suite-menu').querySelectorAll('button')];
  const at = items.indexOf(document.activeElement);
  if (event.key === 'Escape') {
    event.preventDefault();
    setMenu(false, true);
  } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
    event.preventDefault();
    const to = { Home: 0, End: items.length - 1 }[event.key] ?? (at + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
    items[to].focus();
  } else if (event.key === 'Tab') {
    setMenu(false, true);
  }
}
/* A press anywhere else closes an open popover or menu. */
function onOutsidePress(event) {
  for (const [state, id, trigger, set] of [[pop, 'suite-pop', 'suite-pop-trigger', setPop], [menu, 'suite-menu', 'suite-menu-trigger', setMenu]]) {
    if (!state.hidden && !el(id).contains(event.target) && event.target !== el(trigger)) set(false);
  }
}
function onEscape(event) {
  if (event.key !== 'Escape' || tipHidden.value) return;
  tip.hover = false;
  tip.focus = false;
  setTip(false);
}

/* Collections. A move is measured before and after, and the library's layout
   motion carries each item from where it was. */
let serial = 2;
const items = ref([{ id: 1 }, { id: 2 }]);
const listStatus = ref('');
async function addItem() {
  const item = { id: ++serial };
  items.value.push(item);
  await nextTick();
  play(items.value.at(-1).el, 'list-in');
  listStatus.value = `Specimen ${item.id} added.`;
}
async function moveUp(item) {
  const at = items.value.indexOf(item);
  if (at < 1) return;
  const above = items.value[at - 1];
  const before = item.el.getBoundingClientRect();
  const aboveBefore = above.el.getBoundingClientRect();
  items.value.splice(at - 1, 2, item, above);
  await nextTick();
  /* The first item cannot move up, so its button is disabled and focus would
     be lost with it. */
  if (at === 1) item.el.querySelector('button:not([data-up])').focus();
  motion().layout(item.el, before);
  motion().layout(above.el, aboveBefore);
  listStatus.value = `Specimen ${item.id} moved up.`;
}
async function removeItem(item) {
  item.leaving = true;
  const outcome = await play(item.el, 'list-out');
  if (outcome.status === 'cancelled') { item.leaving = false; return; }
  if (item.el.contains(document.activeElement)) el('suite-add').focus();
  items.value.splice(items.value.indexOf(item), 1);
  listStatus.value = `Specimen ${item.id} removed.`;
  if (!items.value.length) {
    await nextTick();
    play(el('suite-empty'), 'empty-in');
  }
}

/* Messages and reactions. */
const messageField = ref(null);
const messages = ref([]);
async function send() {
  const field = messageField.value;
  const text = field.value.trim();
  if (!text) {
    field.setCustomValidity('Enter a message.');
    field.reportValidity();
    return;
  }
  field.setCustomValidity('');
  messages.value.push({ id: messages.value.length + 1, text, liked: false });
  field.value = '';
  await nextTick();
  play(messages.value.at(-1).el, 'message-in');
}
/* A reaction is a toggle, and a toggle's motion is `selection`. The library
   withdrew its `reaction` recipe in 2.3.0, when no component claimed it. */
function react(message, button) {
  message.liked = !message.liked;
  play(button, 'selection');
}

/* Status and notifications. */
const toastHidden = ref(true);
let toastRequest = 0;
async function notify() {
  toastRequest += 1;
  toastHidden.value = false;
  await nextTick();
  play(el('suite-toast'), 'toast-in');
}
async function dismissToast() {
  const request = ++toastRequest;
  el('suite-notify').focus();
  await play(el('suite-toast'), 'toast-out');
  if (request === toastRequest) toastHidden.value = true;
}
/* Real work: twenty-four SHA-256 digests, computed here, one a frame. The
   progress is measured, so the bar itself is the indicator while it runs: a
   continuous recipe is for work that cannot be measured, and the `busy` recipe
   this once played was withdrawn from the library in 2.3.0. */
const work = reactive({ running: false, touched: false, done: 0, status: 'Ready to compute SHA-256 digests in this browser.' });
async function compute() {
  Object.assign(work, { running: true, touched: true, done: 0, status: 'Computing SHA-256 digests locally…' });
  try {
    let digest;
    for (let i = 0; i < 24; i += 1) {
      const bytes = new Uint8Array(32768);
      crypto.getRandomValues(bytes);
      digest = await crypto.subtle.digest('SHA-256', bytes);
      work.done = i + 1;
      await new Promise(requestAnimationFrame);
    }
    const start = [...new Uint8Array(digest)].slice(0, 6).map((value) => value.toString(16).padStart(2, '0')).join('');
    work.status = `Computed 24 digests. Last digest begins ${start}.`;
    play(el('suite-progress'), 'progress-change');
    play(el('suite-work-status'), 'success');
  } catch (error) {
    work.status = `Local computation failed: ${error.message}`;
  } finally {
    work.running = false;
  }
}

/* Media. */
const ART = ['Prismatic atmosphere', 'Layered rhythm', 'Concentric light'];
const art = ref(0);
const captions = ref(true);
function turn(step) {
  art.value = (art.value + step + ART.length) % ART.length;
  play(el('suite-art'), step > 0 ? 'carousel-next' : 'carousel-previous');
}
async function setCaptions(on) {
  captions.value = on;
  if (!on) return;
  await nextTick();
  play(el('suite-caption'), 'caption-in');
}
/* A local image is decoded in this browser and never uploaded. */
const preview = ref(null);
const image = reactive({ shown: false, alt: 'Selected local image', status: '' });
let imageUrl = null;
let imageRequest = 0;
async function pickImage(event) {
  const request = ++imageRequest;
  const file = event.target.files[0];
  if (imageUrl) URL.revokeObjectURL(imageUrl);
  image.shown = false;
  if (!file) return;
  imageUrl = URL.createObjectURL(file);
  preview.value.src = imageUrl;
  image.alt = `Local preview: ${file.name}`;
  try {
    await preview.value.decode();
    if (request !== imageRequest) return;
    image.shown = true;
    image.status = `${file.name} decoded locally; no upload was made.`;
    await nextTick();
    play(preview.value, 'media-in');
  } catch {
    if (request === imageRequest) image.status = 'This file could not be decoded as an image.';
  }
}
const releaseImage = () => { if (imageUrl) URL.revokeObjectURL(imageUrl); };

onMounted(() => {
  document.addEventListener('pointerdown', onOutsidePress);
  document.addEventListener('keydown', onEscape);
  addEventListener('pagehide', releaseImage);
});
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onOutsidePress);
  document.removeEventListener('keydown', onEscape);
  removeEventListener('pagehide', releaseImage);
});
</script>

<template>
<section aria-labelledby="suite-title" class="section" id="component-motion" data-pr-motion="manual">
<div class="section-heading"><div><h2 id="suite-title">Motion for the whole interface.</h2><p>Working local controls, with immediate state changes and interruptible motion. Each example changes its own real UI state.</p></div><a class="section-link" href="docs/motion-components.html">Component motion contracts</a></div>
<nav aria-label="Motion sections" class="suite-jumps"><a class="pr-control" href="#motion">Materials</a><a class="pr-control" href="#component-motion">Live components</a><a class="pr-control" href="#recipe-library">Recipe library</a><a class="pr-control" href="motion-contracts.html">Runtime checks</a></nav>
<div class="suite-grid">
<article class="suite-card pr-haze"><h3>Actions &amp; choice</h3><p>Press, selection and confirmation retain a clear state.</p><div class="suite-row"><button class="pr-button primary" id="suite-action" @click="act">Respond</button><button class="pr-button" id="suite-chip" :aria-pressed="String(pinned)" @click="pin">Pin specimen<span aria-hidden="true" class="pr-indicator" data-kind="selection"></span></button></div><label class="suite-switch"><input checked="" id="suite-switch" type="checkbox" @change="setDetail($event.target.checked)"/><span aria-hidden="true" class="switch-track"><span ref="thumb" class="switch-thumb"></span></span> Show extra detail</label><div aria-label="Compact information specimens" class="suite-row"><span class="pr-tag pr-resin-haze">Label · Prismata</span><span class="pr-tag pr-resin-haze">Tag · Material study</span></div><p id="suite-detail" :hidden="!detail">Additional material details are visible.</p><label class="check-line"><input id="suite-check" type="checkbox" @change="review($event.target.checked)"/><span id="suite-check-label">{{ reviewed ? 'Reviewed ✓' : 'Mark reviewed' }}</span></label><div class="suite-row"><label><input checked="" name="suite-size" type="radio" value="small" @change="setWeight('small', $event.target)"/> Regular</label><label><input name="suite-size" type="radio" value="large" @change="setWeight('large', $event.target)"/> Bold</label></div><label for="suite-range">Sample text size <output id="suite-range-value">{{ size }}px</output></label><input class="range-control" id="suite-range" max="24" min="14" type="range" value="16" @input="setSize($event.target.value)"/><p id="suite-size-sample" :style="sampleStyle">Readable, responsive typography.</p></article>
<article class="suite-card pr-haze"><h3>Forms &amp; validation</h3><form id="suite-form" novalidate="" @submit.prevent="applyName"><label for="suite-name">Local workspace name</label><span class="pr-field-shell"><input aria-describedby="suite-name-help suite-name-error" class="pr-input" id="suite-name" maxlength="30" minlength="3" required="" type="text" value="Studio" ref="nameField" :aria-invalid="invalid === null ? undefined : String(invalid)" @focus="play(nameField, 'field-focus')"/><span aria-hidden="true" class="pr-indicator" data-kind="field"></span></span><p id="suite-name-help">Use at least three visible characters. This updates the title below.</p><p class="suite-error" id="suite-name-error" :hidden="invalid !== true">{{ nameError }}</p><button class="pr-button primary" type="submit">Apply workspace name</button></form><p>Current name: <strong id="suite-name-result">{{ workspace }}</strong></p><button class="pr-button" id="suite-copy" @click="copyName">Copy current name</button><p id="suite-form-result" role="status">{{ formResult }}</p></article>
<article class="suite-card pr-haze"><h3>Tabs &amp; views</h3><div aria-label="Material notes" class="suite-tabs" role="tablist"><button aria-controls="suite-panel-overview" id="suite-tab-overview" role="tab" :aria-selected="String(tab === 'overview')" :tabindex="tab === 'overview' ? 0 : -1" @click="selectTab('overview')" @keydown="onTabKey">Overview<span aria-hidden="true" class="pr-indicator" data-kind="selection"></span></button><button aria-controls="suite-panel-details" id="suite-tab-details" role="tab" :aria-selected="String(tab === 'details')" :tabindex="tab === 'details' ? 0 : -1" @click="selectTab('details')" @keydown="onTabKey">Details<span aria-hidden="true" class="pr-indicator" data-kind="selection"></span></button><button aria-controls="suite-panel-usage" id="suite-tab-usage" role="tab" :aria-selected="String(tab === 'usage')" :tabindex="tab === 'usage' ? 0 : -1" @click="selectTab('usage')" @keydown="onTabKey">Usage<span aria-hidden="true" class="pr-indicator" data-kind="selection"></span></button></div><div aria-labelledby="suite-tab-overview" id="suite-panel-overview" role="tabpanel" tabindex="0" :hidden="tab !== 'overview'"><h4>One material hierarchy</h4><p>Plastic grounds the window, Frost supports tasks, and Resin carries floating controls.</p></div><div aria-labelledby="suite-tab-details" id="suite-panel-details" role="tabpanel" tabindex="0" :hidden="tab !== 'details'"><h4>Edges that stay readable</h4><p>Haze and Stone ripple in place while text holds its position.</p></div><div aria-labelledby="suite-tab-usage" id="suite-panel-usage" role="tabpanel" tabindex="0" :hidden="tab !== 'usage'"><h4>Semantics come first</h4><p>Navigation, selection and focus respond immediately. Motion follows the change.</p></div><p class="stage-note">Arrow keys, Home and End navigate tabs.</p></article>
<article class="suite-card pr-haze"><h3>Disclosure &amp; information</h3><button aria-controls="suite-disclosure-body" class="suite-disclosure" id="suite-disclosure" :aria-expanded="String(disclosure.open)" @click="toggleDisclosure"><span>Read material guidance</span><span aria-hidden="true" id="suite-chevron"><svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><use href="vendor/@prismata/core/assets/icons.svg#chevron"></use></svg></span></button><div aria-labelledby="suite-disclosure" id="suite-disclosure-body" role="region" :hidden="disclosure.hidden" :inert="disclosure.inert"><p>Feather the surface, never the text. Keep focus rings outside animated paint and respect reduced transparency.</p><a href="docs/materials.html">Read material specification</a></div><div class="suite-row"><div class="tooltip-wrap" @pointerenter="hoverTip(true)" @pointerleave="hoverTip(false)"><button aria-describedby="suite-tooltip" class="pr-button" id="suite-tip-trigger" @focus="focusTip(true)" @blur="focusTip(false)">Motion help</button><span class="pr-frost" id="suite-tooltip" role="tooltip" :hidden="tipHidden">Reduced motion always takes priority over speed.</span></div><button aria-controls="suite-pop" class="pr-button" id="suite-pop-trigger" :aria-expanded="String(pop.open)" @click="setPop(!pop.open)">Quick details</button></div><div class="suite-pop pr-frost" id="suite-pop" :hidden="pop.hidden" :inert="pop.inert" @keydown.esc.prevent="setPop(false, true)"><h4>Local preferences</h4><p>The speed factor is shared across this preview.</p><button class="pr-button" id="suite-pop-close" @click="setPop(false, true)">Close details</button></div></article>
<article class="suite-card pr-haze"><h3>Menus &amp; side sheets</h3><button aria-controls="suite-menu" aria-haspopup="menu" class="pr-button" id="suite-menu-trigger" :aria-expanded="String(menu.open)" @click="setMenu(!menu.open)" @keydown.down.prevent="setMenu(true)">List density</button><div aria-label="List density" class="suite-menu pr-frost" id="suite-menu" role="menu" :hidden="menu.hidden" :inert="menu.inert" @keydown="onMenuKey"><button :aria-checked="String(density === 'comfortable')" data-density-choice="comfortable" role="menuitemradio" @click="chooseDensity('comfortable', 'Comfortable')">Comfortable<span aria-hidden="true" class="pr-indicator" data-kind="selection"></span></button><button :aria-checked="String(density === 'compact')" data-density-choice="compact" role="menuitemradio" @click="chooseDensity('compact', 'Compact')">Compact<span aria-hidden="true" class="pr-indicator" data-kind="selection"></span></button></div><ul class="suite-density-list" id="suite-density-list" :data-density="chosenDensity ?? undefined"><li>Plastic foundation</li><li>Frost support</li><li>Resin controls</li></ul><button class="pr-button primary" id="suite-drawer-open" @click="suite.openDrawer()">Open inspector sheet</button></article>
<article class="suite-card pr-haze"><h3>Collections &amp; reordering</h3><p>Add, remove or move a real local item. Measured layout motion preserves where each item came from, including moves beyond 50px.</p><button class="pr-button" id="suite-add" @click="addItem()">Add collection item</button><ol aria-label="Local collection" class="suite-list" id="suite-list"><li v-for="(item, i) in items" :key="item.id" :ref="(el) => { item.el = el; }"><span>Specimen {{ item.id }}</span><button type="button" class="pr-button secondary" data-up :disabled="i === 0 || item.leaving" :aria-label="`Move specimen ${item.id} up`" @click="moveUp(item)">Move up</button><button type="button" class="pr-button secondary" :disabled="item.leaving" :aria-label="`Remove specimen ${item.id}`" @click="removeItem(item)">Remove</button></li></ol><p id="suite-empty" :hidden="items.length > 0">The collection is empty. Add an item to begin.</p><p id="suite-list-status" role="status">{{ listStatus }}</p></article>
<article class="suite-card pr-haze"><h3>Messages &amp; reactions</h3><form id="suite-message-form" @submit.prevent="send"><label for="suite-message">Local message specimen</label><span class="pr-field-shell"><input class="pr-input" id="suite-message" maxlength="160" required="" type="text" value="Materials with a little movement." ref="messageField" @input="$event.target.setCustomValidity('')"/><span aria-hidden="true" class="pr-indicator" data-kind="field"></span></span><button class="pr-button" type="submit">Add to local conversation</button></form><div aria-label="Local conversation" class="suite-conversation" id="suite-conversation" role="log"><article v-for="message in messages" :key="message.id" :ref="(el) => { message.el = el; }" class="pr-bubble"><p>{{ message.text }}</p><button type="button" class="pr-button secondary" :aria-pressed="String(message.liked)" @click="react(message, $event.currentTarget)">{{ message.liked ? 'Appreciated · 1' : 'Appreciate · 0' }}<span class="pr-indicator" data-kind="selection" aria-hidden="true"></span></button></article></div><p class="stage-note">This local demonstration sends nothing to a server.</p></article>
<article class="suite-card pr-haze"><h3>Status &amp; notifications</h3><button class="pr-button primary" id="suite-notify" @click="notify">Show local notification</button><div class="suite-toast pr-frost" id="suite-toast" :hidden="toastHidden"><p role="status">Local notification: your chosen motion settings are active.</p><button class="pr-button" id="suite-toast-close" @click="dismissToast">Dismiss notification</button></div><button class="pr-button" id="suite-work" :disabled="work.running" :aria-busy="work.touched ? String(work.running) : undefined" @click="compute">Hash 24 local samples</button><label for="suite-progress">Local computation</label><progress id="suite-progress" max="24" :value="work.done" :aria-busy="work.touched ? String(work.running) : undefined"></progress><p id="suite-work-status" role="status">{{ work.status }}</p></article>
<article class="suite-card pr-haze"><h3>Media &amp; carousels</h3><div aria-label="Material atmosphere studies" aria-roledescription="carousel" class="suite-gallery" id="suite-gallery" role="group"><div class="suite-art" id="suite-art" role="img" :data-art="art" :aria-label="ART[art]"></div><p aria-live="polite" id="suite-caption" :hidden="!captions">{{ ART[art] }} · {{ art + 1 }} of 3</p><div class="suite-row"><button class="pr-button" id="suite-prev" @click="turn(-1)">Previous study</button><button class="pr-button" id="suite-next" @click="turn(1)">Next study</button></div></div><label class="check-line"><input checked="" id="suite-captions" type="checkbox" @change="setCaptions($event.target.checked)"/> Show caption</label><label for="suite-image">Preview a local image</label><input accept="image/*" id="suite-image" type="file" @change="pickImage"/><img id="suite-image-preview" ref="preview" :hidden="!image.shown" :alt="image.alt"/><p id="suite-image-status" role="status">{{ image.status }}</p></article>
</div>
<p class="stage-note" id="suite-live-status" role="status">{{ suite.live }}</p>
</section>
</template>
