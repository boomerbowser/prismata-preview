<script setup>
/* Foundations (design 5, direction A): eight topics, each a Frost tile with
   a small specimen drawn from Prismata's own classes (every pair allowed on
   Frost as a frame, R-9). Four a row on a desktop, one on a phone. The
   specimens are pictures: inert, out of the tab order and hidden from
   assistive technology; the topic's name is the way in. */
import { usePage } from '../composables/page.js';

const { root, data } = usePage();
const { topics, palettes } = data;
const LEVELS = [['float', 4, 'Floats'], ['content', 2, 'Raised'], ['dipped', 0, 'Sinks in']];
const OVERLAYS = ['Glimmer', 'Reverie', 'Oasis', 'Aura', 'Sky'];
</script>

<template>
  <header class="a-page-head">
    <h1 class="a-display a-page-title">Foundations</h1>
    <p class="a-page-line">What every Prismata screen is made of, on every platform.</p>
  </header>
  <ul class="a-topics">
    <li v-for="topic in topics" :key="topic.key" class="a-topic pr-frost">
      <div class="a-specimen" :data-topic="topic.key" aria-hidden="true" inert>
        <template v-if="topic.key === 'materials'">
          <span class="pr-haze raised a-plate">Haze</span><span class="pr-resin a-pill">Resin</span><span class="pr-stone raised a-label">Stone</span>
        </template>
        <template v-else-if="topic.key === 'colour'">
          <span v-for="p in palettes" :key="p.key" class="pr-resin a-dot"><i :style="{ '--swatch-light': p.light.primary, '--swatch-dark': p.dark.primary }" class="a-swatch-ink" /></span>
        </template>
        <template v-else-if="topic.key === 'type'">
          <span class="a-display a-aa">Aa</span><span class="a-type-name">Manrope</span>
        </template>
        <template v-else-if="topic.key === 'elevation'">
          <span v-for="[level, n, word] in LEVELS" :key="level" class="a-meter-row"><span class="a-elev" :data-step="n" aria-hidden="true"><i /><i /><i /></span>{{ word }}</span>
        </template>
        <template v-else-if="topic.key === 'motion'">
          <button class="pr-button primary" type="button" data-prismata-state="convex"><span class="pr-button-face">Hover</span></button>
          <button class="pr-button primary" type="button" data-prismata-state="dipped"><span class="pr-button-face">Press</span></button>
        </template>
        <template v-else-if="topic.key === 'spacing'">
          <span class="pr-haze raised a-block" /><span class="pr-haze raised a-block" /><span class="a-caption">16pt between</span>
        </template>
        <template v-else-if="topic.key === 'atmosphere'">
          <input class="a-range" type="range" min="15" max="100" value="100" tabindex="-1"><span class="a-range-value">100</span>
        </template>
        <template v-else-if="topic.key === 'overlays'">
          <span v-for="name in OVERLAYS" :key="name" class="pr-stone raised a-label">{{ name }}</span>
        </template>
      </div>
      <h2 class="a-topic-title"><a class="a-link" :href="root + topic.href">{{ topic.name }}</a></h2>
      <p class="a-topic-line">{{ topic.line }}</p>
    </li>
  </ul>
</template>
