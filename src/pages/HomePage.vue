<script setup>
/* The front page (design 5, direction A, approved 16 December 2026).
 *
 * The headline, one line and two actions on the left; on the right the depth
 * card, with a meter beside each of its parts. The card is drawn only from
 * Prismata's classes: a Frost panel; raised Haze to read; a Resin field with a
 * dipped well to type into (R-50); Resin buttons to press. Elevation says what
 * each part is for (R-32). On a phone the meters sit inline above each layer.
 *
 * The card's two buttons rest in the states the board draws them in, "Copy
 * link" convex and "Share" concave, held with core's `data-prismata-state`
 * (P-40 A), so the bending shows on a phone that cannot hover. A pointer or a
 * keyboard on the buttons lets them go, and they answer live.
 */
import { computed, onMounted, ref } from 'vue';
import { announce } from '../composables/announce.js';
import { usePage } from '../composables/page.js';
import { preferences, setPreferences } from '../composables/preferences.js';
import { SITE_DEFAULTS } from '../site.js';

const { root, data } = usePage();
const { palettes } = data;

/* The palette is the reader's saved one once the page has mounted, and the
   site's resting one until then, which is what the server rendered. A palette
   generated in the Playground is none of these eight. */
const palette = computed(() => {
  const saved = preferences.state?.palette;
  return saved === undefined ? SITE_DEFAULTS.palette : (typeof saved === 'string' ? saved : null);
});
const paletteName = computed(() => palettes.find((p) => p.key === palette.value)?.name ?? 'Your palette');
const mode = computed(() => (preferences.ready ? preferences.mode : null));
const usePalette = (key) => setPreferences({ palette: key });

/* The picker is a radio group: arrows move the choice, as a radio group's do. */
function onPickerKey(event) {
  const group = event.currentTarget;
  const radios = [...group.querySelectorAll('[role=radio]')];
  const at = radios.indexOf(document.activeElement);
  let step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
  if (at < 0 || !step) return;
  if (getComputedStyle(group).direction === 'rtl' && ['ArrowRight', 'ArrowLeft'].includes(event.key)) step = -step;
  event.preventDefault();
  const next = radios[(at + step + radios.length) % radios.length];
  next.focus();
  usePalette(next.dataset.palette);
}

/* The record's rest levels, from sunk in to floating (neumorphicMotion's
   restLevel, plus dipped below the page), and each part's level. */
const LEVELS = ['dipped', 'flat', 'content', 'panel', 'float'];
const step = (level) => LEVELS.indexOf(level);
const METERS = {
  read: [['panel', 'The card is a Frost panel', 'frame'], ['content', 'What you read is raised', 'read']],
  field: [['float', 'The field floats'], ['dipped', 'Where you type sinks in']],
  press: [['float', 'A button swells on hover'], ['dipped', 'and sinks when pressed']],
};

/* The held states, let go while a pointer or the keyboard is on the buttons. */
const actions = ref(null);
const held = ref(true);
const release = () => { held.value = false; };
const hold = (event) => {
  if (actions.value?.contains(document.activeElement) && event?.type !== 'focusout') return;
  held.value = true;
};
const name = ref('');
async function copyLink() {
  try {
    await navigator.clipboard.writeText(location.href);
    announce('Link copied.');
  } catch { announce('The browser did not allow copying.'); }
}
onMounted(() => { held.value = !actions.value?.matches(':hover'); });
</script>

<template>
  <section class="a-hero" aria-labelledby="home-title">
    <div class="a-hero-text">
      <h1 id="home-title" class="a-display a-hero-title">Glass that answers your touch.</h1>
      <p class="a-hero-line">One design system, drawn in Sketch, built for every platform.</p>
      <div class="a-hero-actions">
        <a class="pr-button primary" :href="`${root}get-started.html`"><span class="pr-button-face">Get started</span></a>
        <a class="pr-button" :href="`${root}foundations.html`"><span class="pr-button-face">Explore the foundations</span></a>
      </div>
      <div class="a-palettes" role="radiogroup" aria-label="Palette" @keydown="onPickerKey">
        <button
          v-for="p in palettes" :key="p.key" class="pr-button a-swatch" type="button" role="radio"
          :data-palette="p.key" :aria-checked="String(p.key === palette)" :tabindex="p.key === palette ? 0 : -1"
          :aria-label="p.name" :style="{ '--swatch-light': p.light.primary, '--swatch-dark': p.dark.primary }"
          @click="usePalette(p.key)"
        ><span class="a-swatch-ink" aria-hidden="true" /></button>
      </div>
    </div>

    <figure class="a-depth" aria-labelledby="depth-caption">
      <figcaption id="depth-caption" class="visually-hidden">How deep each part of a Prismata card sits, and why.</figcaption>
      <div class="a-card pr-frost">
        <p class="a-tag" aria-hidden="true"><span class="a-meter" :data-step="step('content')"><i /><i /><i /><i /><i /></span>Raised: to read</p>
        <div class="a-card-read pr-haze raised">
          <h2>Share this palette</h2>
          <p>{{ paletteName }}<template v-if="mode">, {{ mode }}</template>. Anyone with the link can view it.</p>
        </div>
        <p class="a-tag" aria-hidden="true"><span class="a-meter" :data-step="step('dipped')"><i /><i /><i /><i /><i /></span>Sinks in: to type</p>
        <label class="a-card-field">
          <span class="visually-hidden">Name or email</span>
          <span class="pr-field-shell block"><input v-model="name" class="pr-input" type="text" autocomplete="off" placeholder="Add a name or email"></span>
        </label>
        <p class="a-tag" aria-hidden="true"><span class="a-meter" :data-step="step('float')"><i /><i /><i /><i /><i /></span>Floats: to press</p>
        <div
          ref="actions" class="a-card-actions"
          @pointerenter="release" @pointerleave="hold" @focusin="release" @focusout="hold"
        >
          <button class="pr-button" type="button" :data-prismata-state="held ? 'convex' : undefined" @click="copyLink">
            <span class="pr-button-face">Copy link</span>
          </button>
          <button class="pr-button primary" type="button" :data-prismata-state="held ? 'dipped' : undefined" @click="copyLink">
            <span class="pr-button-face">Share</span>
          </button>
        </div>
      </div>
      <ul class="a-meters">
        <li v-for="(rows, part) in METERS" :key="part" :class="`a-meters-${part}`">
          <span v-for="[level, text] in rows" :key="text" class="a-meter-row">
            <span class="a-meter" :data-step="step(level)" aria-hidden="true"><i /><i /><i /><i /><i /></span>{{ text }}
          </span>
        </li>
      </ul>
    </figure>
  </section>
</template>
