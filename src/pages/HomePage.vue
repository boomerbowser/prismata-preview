<script setup>
/* The front page: Prismata set as a specimen book.
 *
 * Every plate is drawn by the stylesheet that ships, and every figure on it
 * was read by the build from the installed package or from this site's own
 * verification records, so nothing here can state a number the build did not
 * find.
 */
import { computed, nextTick, ref } from 'vue';
import { usePage } from '../composables/page.js';
import { preferences, setPreferences } from '../composables/preferences.js';
import HomePlate from './HomePlate.vue';

const { version, data } = usePage();
const { palettes, type, materials, platforms, evidence } = data;

/* Re-inking. The palette is the reader's saved one once the page has mounted,
   and the library's default until then, which is what the server rendered. A
   palette generated in the Playground is none of these six. */
const palette = computed(() => {
  const saved = preferences.state?.palette;
  return saved === undefined ? data.defaultPalette : (typeof saved === 'string' ? saved : null);
});
const usePalette = (key) => setPreferences({ palette: key });

const swatch = (p) => ({
  '--swatch-seed': p.seed, '--swatch-companion': p.companion, '--swatch-glow': p.glow,
  '--swatch-light': p.light.primary, '--swatch-dark': p.dark.primary, '--swatch-canvas': p.light.canvas,
});
const inks = (p) => [
  ['Primary, light', p.light.primary], ['Primary, dark', p.dark.primary], ['Companion', p.companion],
  ['Glow', p.glow], ['Canvas, light', p.light.canvas], ['Canvas, dark', p.dark.canvas],
];

/* The rail is a radio group: arrows move the choice, as a radio group's do. */
function onRailKey(event) {
  const rail = event.currentTarget;
  const radios = [...rail.querySelectorAll('[role=radio]')];
  const at = radios.indexOf(document.activeElement);
  let step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
  if (at < 0 || !step) return;
  if (getComputedStyle(rail).direction === 'rtl' && ['ArrowRight', 'ArrowLeft'].includes(event.key)) step = -step;
  event.preventDefault();
  const next = radios[(at + step + radios.length) % radios.length];
  next.focus();
  usePalette(next.dataset.palette);
}

const SAMPLES = {
  display: 'Plastic, Frost, Resin',
  title: 'Every layer forward costs more',
  heading: 'Resin never contains Resin',
  subheading: 'A check mark means validated, never selected',
  body: 'Text stays opaque and crisp. Content fills use 80% opacity with a feathered perimeter outside the reading area.',
  caption: 'Feathering applies only to an isolated paint layer.',
};
const capital = (word) => word[0].toUpperCase() + word.slice(1);

const SHADOWS = [['contact', 'Contact'], ['content', 'Content'], ['panel', 'Panel'], ['float', 'Float'], ['cast', 'Cast']];
const RADII = [
  ['Choice', 'var(--pr-choice-box-radius)', 'choice'], ['Field', 'calc(var(--pr-radius) - 8px)', 'field'],
  ['Well', 'calc(var(--pr-radius) - 7px)', 'well'], ['Content', 'var(--pr-radius)', 'content'],
  ['Action', '999px', 'action'],
];

/* The motion plate plays a material's own recipe on the specimen, which wears
   that material while it does. */
const RECIPES = [['plastic', 'Plastic'], ['frost', 'Frost'], ['resin', 'Resin'], ['haze', 'Haze']];
const specimen = ref(null);
const material = ref('frost');
async function play(recipe) {
  if (!window.PrismataMotion) return;
  material.value = recipe;
  await nextTick();
  window.PrismataMotion.play(specimen.value, recipe);
}
</script>

<template>
  <section class="frontispiece" aria-labelledby="home-title">
    <div class="frontis-stage pr-plastic">
      <div class="frontis-art" aria-hidden="true"><span class="art-band" /><span class="art-sun" /><span class="art-moon" /></div>
      <p class="pr-stone specimen-label label-plastic" aria-hidden="true">Plastic</p>
      <div class="frontis-pane pr-frost">
        <p class="pr-stone specimen-label label-frost" aria-hidden="true">Frost</p>
        <div class="frontis-well pr-haze">
          <p class="pr-stone specimen-label label-haze" aria-hidden="true">Haze</p>
          <h1 id="home-title">Prismata</h1>
          <p class="frontis-lede">The material language of Meridian Digital’s products.</p>
          <div class="frontis-actions">
            <span class="resin-callout"><a class="pr-button primary" href="docs/principles.html">Read the foundations</a><span class="pr-stone specimen-label label-resin" aria-hidden="true">Resin</span></span>
            <a class="pr-button" href="playground.html">Open the playground</a>
          </div>
          <p class="frontis-fact">Version {{ version }}, eight palettes, {{ data.components }} components.</p>
        </div>
      </div>
      <div class="palette-rail pr-frost" role="radiogroup" aria-labelledby="rail-title" @keydown="onRailKey">
        <p id="rail-title" class="palette-rail-title">Re-ink the book</p>
        <button
          v-for="p in palettes" :key="p.key" class="pr-nav-item palette-option" type="button" role="radio"
          :aria-checked="String(p.key === palette)" :data-palette="p.key" :style="swatch(p)"
          :tabindex="preferences.ready ? (p.key === palette ? 0 : -1) : undefined" @click="usePalette(p.key)"
        >
          <span class="swatch-chip" aria-hidden="true"><i /><i /><i /></span>
          <span class="swatch-name">{{ p.name }}</span>
        </button>
      </div>
    </div>
  </section>
  <div class="plates">
    <HomePlate
      :number="1" id="colour" title="Colour" href="docs/colors.html" link="Read Colour"
      lede="Eight authored palettes. Each one changes the brand colours and none of them changes what an error looks like."
    >
      <ol class="palette-list">
        <li v-for="p in palettes" :key="p.key" class="palette-row" :data-palette-row="p.key">
          <div class="palette-row-head">
            <h3>{{ p.name }}</h3>
            <p>{{ p.description }}</p>
            <button
              class="pr-button palette-use" type="button" :data-palette="p.key"
              :aria-pressed="String(p.key === palette)" @click="usePalette(p.key)"
            >Use {{ p.name }}</button>
          </div>
          <div class="palette-inks">
            <span v-for="[name, value] in inks(p)" :key="name" class="ink">
              <span class="ink-tile" :style="{ '--ink': value }" />
              <span class="ink-name">{{ name }}</span>
              <code>{{ value.toUpperCase() }}</code>
            </span>
          </div>
        </li>
      </ol>
    </HomePlate>
    <HomePlate
      :number="2" id="type" title="Type" href="docs/principles.html#typography-and-reading" link="Read Typography"
      lede="Manrope, bundled with the package. Six roles, each set here at its own size."
    >
      <div class="type-plate">
        <div class="type-face" aria-hidden="true">
          <span class="type-glyphs">Aa</span>
          <span class="type-weights"><span v-for="w in [400, 500, 600, 700, 800]" :key="w" :style="{ fontWeight: w }">{{ w }}</span></span>
          <span class="type-set">ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz 0123456789</span>
        </div>
        <ol class="type-ramp">
          <li v-for="row in type" :key="row.role" class="type-row" :class="`type-${row.role}`">
            <p class="type-meta"><strong>{{ capital(row.role) }}</strong><span>{{ row.size }}px on {{ row.leading }}</span></p>
            <p class="type-sample" lang="en">{{ SAMPLES[row.role] || row.role }}</p>
          </li>
        </ol>
      </div>
    </HomePlate>
    <HomePlate
      :number="3" id="materials" title="Materials" href="docs/materials.html" link="Read Materials" wide
      lede="Plastic, Frost and Resin, back to front. Each layer forward is more translucent and reserved for what is nearer the reader."
    >
      <div class="stack-stage pr-plastic">
        <div class="frontis-art" aria-hidden="true"><span class="art-band" /><span class="art-sun" /><span class="art-moon" /></div>
        <div class="stack-frost pr-frost">
          <div class="stack-haze pr-haze"><p>Reading content sits in Haze, inside the layer that holds it.</p></div>
          <span class="pr-button primary stack-resin" aria-hidden="true">Resin control</span>
        </div>
        <div class="stack-mirage pr-mirage" aria-hidden="true"><span class="pr-stone">Mirage</span></div>
      </div>
      <ol class="material-index">
        <li v-for="m in materials" :key="m.name">
          <h3>{{ m.name }}</h3>
          <p>{{ m.role }}.</p>
          <code>{{ m.code }}</code>
        </li>
      </ol>
    </HomePlate>
    <HomePlate
      :number="4" id="depth" title="Depth and shape" href="docs/tokens.html" link="Read Tokens"
      lede="Elevation describes a relationship. Five shadows, each a pair, and radii that nest inside one another."
    >
      <div class="depth-grid">
        <div class="depth-stage pr-plastic">
          <div class="frontis-art" aria-hidden="true"><span class="art-band" /><span class="art-sun" /></div>
          <ol class="depth-tiles">
            <li v-for="[key, label] in SHADOWS" :key="key" class="depth-tile pr-frost" :style="{ boxShadow: `var(--pr-shadow-${key})` }">
              <span>{{ label }}</span>
              <code>--pr-shadow-{{ key }}</code>
            </li>
          </ol>
        </div>
        <ol class="radius-tiles">
          <li v-for="[label, value, name] in RADII" :key="name" class="radius-tile" :class="`radius-${name}`">
            <span class="radius-shape" :style="{ borderRadius: value }" />
            <span>{{ label }}</span>
          </li>
        </ol>
      </div>
    </HomePlate>
    <HomePlate
      :number="5" id="motion" title="Motion" href="docs/motion.html" link="Read Motion"
      lede="Every motion answers a hand, and nothing moves at rest. Press one to play its material recipe."
    >
      <div class="hub-motion-bench">
        <div class="hub-motion-stage pr-plastic">
          <div class="frontis-art" aria-hidden="true"><span class="art-band" /><span class="art-sun" /></div>
          <div id="motion-specimen" ref="specimen" class="hub-motion-specimen" :class="`pr-${material}`" data-pr-motion="manual">
            <p class="pr-stone">Specimen</p>
          </div>
        </div>
        <div class="hub-motion-controls" role="group" aria-label="Play a material recipe">
          <button v-for="[key, label] in RECIPES" :key="key" class="pr-button hub-motion-play" type="button" :data-play="key" @click="play(key)">Play {{ label }}</button>
        </div>
      </div>
    </HomePlate>
    <HomePlate
      :number="6" id="platforms" title="Platforms" href="platforms.html" link="See every platform"
      lede="One specification, rendered by a library for each platform. Each must match the reference here."
    >
      <ol class="platform-list">
        <li v-for="lib in platforms" :key="lib.framework" class="platform" :class="{ 'is-built': lib.built }">
          <h3>{{ lib.framework }}</h3>
          <p class="platform-state">{{ lib.state }}</p>
          <p class="platform-package">
            <template v-if="lib.package"><code>{{ lib.package }}</code><template v-if="lib.version">{{ ' ' }}<span>{{ lib.version }}</span></template></template>
            <span v-else>Not yet published</span>
          </p>
        </li>
      </ol>
    </HomePlate>
    <HomePlate
      :number="7" id="evidence" title="Evidence" href="verification/report.html" link="Read the verification report"
      lede="Claims here are bounded and checked. Each figure below is read from a record the checks wrote."
    >
      <div class="pr-table-scroll ledger-wrap">
        <table class="pr-table ledger">
          <caption class="visually-hidden">Checks recorded by this site</caption>
          <thead><tr><th scope="col">Count</th><th scope="col">What</th><th scope="col">Result</th></tr></thead>
          <tbody>
            <tr v-for="[figure, what, note] in evidence" :key="what">
              <th scope="row"><span class="ledger-figure">{{ figure }}</span></th>
              <td>{{ what }}</td>
              <td>{{ note }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </HomePlate>
  </div>
</template>
