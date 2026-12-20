<script setup>
/* Motion studies: each material's signature, replayable at the reader's
   speed, then working components and the recipe library. Nothing here loops;
   every motion answers a press. */
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue';
import { stage } from '../composables/announce.js';
import { usePage } from '../composables/page.js';
import { preferences, reapplyPreferences, setPreferences } from '../composables/preferences.js';
import { vRange } from '../composables/range.js';
import MotionSuite from './MotionSuite.vue';
import RecipeLibrary from './RecipeLibrary.vue';
import SuiteDrawer from './SuiteDrawer.vue';

const { data } = usePage();
const { palettes } = data;
const motion = () => window.PrismataMotion;

const prefs = computed(() => preferences.state ?? data.defaults);

/* A select's value is a property, never an attribute. */
const modeField = ref(null);
const paletteField = ref(null);
const direction = ref(null);

/* The durations the page states are the ones the library resolved for this
   reader's speed, read back from the document once they are applied. */
const durations = reactive({ material: '1000ms', liquid: '1400ms', flow: '1200ms' });
const systemStatus = ref('');
function reflect() {
  const style = document.documentElement.style;
  for (const name of Object.keys(durations)) durations[name] = style.getPropertyValue(`--pr-${name}`) || durations[name];
  if (motion().reduced()) motion().stopAll();
  systemStatus.value = motion().reduced()
    ? 'Reduced motion active: state changes are immediate.' : 'Standard motion: finite and interruptible.';
  modeField.value.value = prefs.value.mode;
  paletteField.value.value = typeof prefs.value.palette === 'string' ? prefs.value.palette : '';
}

const saveStatus = ref('');
function update(delta) {
  setPreferences(delta);
  saveStatus.value = preferences.storage
    ? 'Appearance and motion preferences saved for this preview.' : 'Storage unavailable; controls still work for this visit.';
}
function changeSpeed(event) {
  motion().stopAll();
  update({ motionSpeed: Number(event.target.value) });
}

/* Replays. Only the latest reports its outcome. */
const result = ref('Nothing loops. Replay a material to inspect its movement.');
const overlayGone = ref(false);
let latest = 0;
async function replay(name, button) {
  const current = ++latest;
  result.value = `Playing ${name}…`;
  if (name === 'overlay') overlayGone.value = false;
  await nextTick();
  const outcome = await motion().play(document.getElementById(`motion-${name}`), name, { rate: 1, direction: direction.value.value });
  if (current !== latest) return;
  const said = { instant: 'shown immediately (reduced motion or animation unavailable).', cancelled: 'stopped.' };
  result.value = `${button.getAttribute('aria-label')}: ${said[outcome.status] || 'complete.'}`;
}
async function exitOverlay() {
  const current = ++latest;
  overlayGone.value = false;
  await nextTick();
  const outcome = await motion().play(document.getElementById('motion-overlay'), 'overlay-out', { rate: 1, direction: direction.value.value });
  if (outcome.status !== 'cancelled') overlayGone.value = true;
  if (current === latest) result.value = `Overlay exit: ${outcome.status}. Replay the overlay to bring it back.`;
}
const openDialog = () => stage.show({ direction: direction.value.value });

let reducedMotion = null;
onMounted(() => {
  watch(() => [preferences.state, preferences.mode], () => nextTick(reflect), { immediate: true, deep: true });
  reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  reducedMotion.addEventListener('change', reapplyPreferences);
  reducedMotion.addEventListener('change', reflect);
});
onBeforeUnmount(() => {
  reducedMotion?.removeEventListener('change', reapplyPreferences);
  reducedMotion?.removeEventListener('change', reflect);
});
</script>

<template>
<noscript><p>Enable JavaScript to replay and adjust the motion studies.</p></noscript><section class="section" id="motion"><div class="section-heading"><div><h1>Quick to respond. Light to move.</h1><p>These studies show liquid pressure, moving light, feathered contours and dimensional transitions. Larger compositions can travel beyond 50px. Replay each material’s signature, then try the directional overlay.</p></div><a class="section-link" href="docs/motion.html">Motion specification</a></div><div class="motion-controls"><label for="motion-mode">Appearance <span class="pr-field-shell"><select class="pr-input" id="motion-mode" ref="modeField" @change="update({ mode: $event.target.value })"><option value="system">Auto</option><option value="light">Light</option><option value="dark">Dark</option></select><span aria-hidden="true" class="pr-indicator" data-kind="field"></span></span></label><label for="motion-palette">Palette <span class="pr-field-shell"><select class="pr-input" id="motion-palette" ref="paletteField" @change="update({ palette: $event.target.value })"><option v-for="p in palettes" :key="p.key" :value="p.key">{{ p.name }}</option></select><span aria-hidden="true" class="pr-indicator" data-kind="field"></span></span></label></div><div class="motion-controls"><label for="motion-speed">Animation speed <output id="motion-speed-value">{{ prefs.motionSpeed }}×</output><input id="motion-speed" max="2" min="0.25" step="0.25" type="range" v-range :value="prefs.motionSpeed" @input="changeSpeed"/></label><label class="check-line"><input id="reduce-motion" type="checkbox" :checked="prefs.reduceMotion" @change="update({ reduceMotion: $event.target.checked })"/> Reduce motion</label><label for="flow-direction">Overlay direction <span class="pr-field-shell"><select class="pr-input" id="flow-direction" ref="direction"><option value="cycle">Cycle directions</option><option value="left">From left</option><option value="right">From right</option><option value="top">From top</option><option value="bottom">From bottom</option></select><span aria-hidden="true" class="pr-indicator" data-kind="field"></span></span></label><p id="motion-system-status">{{ systemStatus }}</p></div><p class="stage-note">Speed applies to the whole preview and is saved with your theme. Default sequences stay under two seconds; each animation is capped at five seconds.</p><div class="motion-grid"><article class="motion-card"><div class="motion-stage"><div class="motion-piece pr-plastic" id="motion-plastic"><span class="motion-label">Plastic</span></div></div><div class="motion-caption"><div><h3>Plastic</h3><p>Levitate · <span data-duration="material">{{ durations.material }}</span></p></div><button aria-label="Replay Plastic" class="pr-button" data-replay="plastic" type="button" @click="replay('plastic', $event.currentTarget)">Replay</button></div></article><article class="motion-card"><div class="motion-stage"><div class="motion-piece pr-frost" id="motion-frost"><span class="motion-label">Frost</span></div></div><div class="motion-caption"><div><h3>Frost</h3><p>Emerge · <span data-duration="material">{{ durations.material }}</span></p></div><button aria-label="Replay Frost" class="pr-button" data-replay="frost" type="button" @click="replay('frost', $event.currentTarget)">Replay</button></div></article><article class="motion-card"><div class="motion-stage"><div class="motion-piece pr-resin" id="motion-resin"><span class="motion-label">Resin</span></div></div><div class="motion-caption"><div><h3>Resin</h3><p>Liquefy · <span data-duration="liquid">{{ durations.liquid }}</span></p></div><button aria-label="Replay Resin" class="pr-button" data-replay="resin" type="button" @click="replay('resin', $event.currentTarget)">Replay</button></div></article><article class="motion-card"><div class="motion-stage"><div class="motion-piece pr-haze" id="motion-haze"><span class="motion-label">Haze</span></div></div><div class="motion-caption"><div><h3>Haze</h3><p>Breathe · <span data-duration="material">{{ durations.material }}</span></p></div><button aria-label="Replay Haze" class="pr-button" data-replay="haze" type="button" @click="replay('haze', $event.currentTarget)">Replay</button></div></article><article class="motion-card"><div class="motion-stage"><div class="motion-piece pr-stone" id="motion-stone"><span class="motion-label">Stone</span></div></div><div class="motion-caption"><div><h3>Stone</h3><p>Ripple · <span data-duration="material">{{ durations.material }}</span></p></div><button aria-label="Replay Stone" class="pr-button" data-replay="stone" type="button" @click="replay('stone', $event.currentTarget)">Replay</button></div></article><article class="motion-card"><div class="motion-stage"><div class="motion-piece pr-overlay" id="motion-overlay" :hidden="overlayGone"><span class="motion-label">Glimmer</span></div></div><div class="motion-caption"><div><h3>Overlay</h3><p>Flow · <span data-duration="flow">{{ durations.flow }}</span></p></div><button aria-label="Replay the overlay" class="pr-button" data-replay="overlay" type="button" @click="replay('overlay', $event.currentTarget)">Replay</button></div></article></div><button class="pr-button" id="overlay-exit" type="button" @click="exitOverlay">Replay the overlay's exit</button><p class="stage-note" id="motion-result" role="status">{{ result }}</p><button class="pr-button primary" id="motion-dialog" type="button" @click="openDialog">Try the modal transition</button></section>
<MotionSuite />
<RecipeLibrary />
<SuiteDrawer />
<p id="motion-preference-status" role="status">{{ saveStatus }}</p>
</template>
