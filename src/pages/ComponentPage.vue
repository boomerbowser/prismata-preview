<script setup>
/* A component page (design 5, direction A; the Button board). The name, one
   line, four tabs; the component in its states on a Frost plate, held with
   core's `data-prismata-state` (P-40 A) so they show without a pointer; then
   Availability (4A): one raised Haze row per library on Frost, with a link
   to its documentation or a disabled "Coming soon".

   The board draws the Overview tab. Its specimens are live and rendered from
   the component model core publishes (5A, Meridian, 16 December 2026): every
   state of the record's state map, each held as its family draws it. The other
   three tabs read the installed catalogue's entry for the component (anatomy,
   states and semantics), so they say only what Prismata publishes. */
import { ref } from 'vue';
import { usePage } from '../composables/page.js';
import ModelSpecimen from '../model/ModelSpecimen.vue';

const { data } = usePage();
const { component, libraries, model, patterns, icons, base } = data;
const TABS = [['overview', 'Overview'], ['anatomy', 'Anatomy'], ['states', 'States'], ['accessibility', 'Accessibility']];
const FAMILY = { rest: 'at rest', convex: 'convex', dipped: 'dipped', focus: 'focus ring', quiet: 'quiet', held: 'held', signal: 'signal', content: 'content', lift: 'lifted', raised: 'raised' };
const STATES = Object.entries(model.states).map(([state, s]) => [state, `${state[0].toUpperCase() + state.slice(1)}: ${FAMILY[s.family] || s.family}`]);
const open = ref('overview');

/* Tabs: arrows move between them, Home and End go to the ends. */
function onTabKey(event) {
  const keys = TABS.map(([key]) => key);
  const at = keys.indexOf(open.value);
  const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: keys.length - 1 }[event.key];
  if (to === undefined) return;
  event.preventDefault();
  open.value = keys[(to + keys.length) % keys.length];
  event.currentTarget.querySelector(`#tab-${open.value}`)?.focus();
}
</script>

<template>
  <header class="a-doc-head">
    <h1 class="a-display a-doc-title">{{ component.name }}</h1>
    <p class="a-doc-line">{{ data.line }}</p>
  </header>
  <div class="a-tabs" role="tablist" aria-label="About this component" @keydown="onTabKey">
    <button
      v-for="[key, label] in TABS" :id="`tab-${key}`" :key="key" class="pr-button quiet" type="button" role="tab"
      :aria-selected="String(open === key)" :aria-controls="`panel-${key}`" :tabindex="open === key ? 0 : -1"
      :data-prismata-state="open === key ? 'dipped' : undefined"
      @click="open = key"
    ><span class="pr-button-face">{{ label }}</span></button>
  </div>

  <section id="panel-overview" class="a-tab-panel" role="tabpanel" aria-labelledby="tab-overview" :hidden="open !== 'overview'">
    <div class="a-states pr-frost" :data-component="component.id" :aria-label="`The ${component.name.toLowerCase()} in its states`" role="group">
      <figure v-for="[state, caption] in STATES" :key="state" class="a-state" :data-model-state="state">
        <ModelSpecimen :component="model" :patterns="patterns" :state="state" :icons="icons" :base="base" />
        <figcaption>{{ caption }}</figcaption>
      </figure>
    </div>
    <h2 id="availability" class="a-section-title">Availability</h2>
    <ul class="a-availability pr-frost">
      <li v-for="lib in libraries" :key="lib.name" class="a-availability-row pr-haze raised">
        <div><h3>{{ lib.name }}</h3><p>{{ lib.on }}. {{ lib.status }}.</p></div>
        <a v-if="lib.docs" class="pr-button" :href="lib.docs"><span class="pr-button-face">Open the {{ lib.short }} docs</span></a>
        <button v-else class="pr-button" type="button" disabled><span class="pr-button-face">Coming soon</span></button>
      </li>
    </ul>
  </section>
  <section id="panel-anatomy" class="a-tab-panel" role="tabpanel" aria-labelledby="tab-anatomy" :hidden="open !== 'anatomy'">
    <p>{{ component.anatomy }}</p>
    <p>{{ component.material }}.</p>
    <p>{{ component.geometry }}.</p>
  </section>
  <section id="panel-states" class="a-tab-panel" role="tabpanel" aria-labelledby="tab-states" :hidden="open !== 'states'">
    <ul><li v-for="state in component.states" :key="state">{{ state[0].toUpperCase() + state.slice(1) }}</li></ul>
  </section>
  <section id="panel-accessibility" class="a-tab-panel" role="tabpanel" aria-labelledby="tab-accessibility" :hidden="open !== 'accessibility'">
    <p>{{ component.semantics }}</p>
  </section>
</template>
