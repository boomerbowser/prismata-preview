<script setup>
/* Foundations (design 5, direction A; the topics as Meridian set them, 20 December 2026): eight topics, each a Frost tile with
   a small specimen drawn from Prismata's own classes (every pair allowed on
   Frost as a frame, R-9). Four a row on a desktop, one on a phone. The
   specimens are pictures: inert, out of the tab order and hidden from
   assistive technology; the topic's name is the way in. */
import { usePage } from '../composables/page.js';

const { root, data } = usePage();
const { topics, palettes } = data;
const LEVELS = [['float', 4, 'Floats'], ['content', 2, 'Raised'], ['dipped', 0, 'Sinks in']];
</script>

<template>
  <header class="a-page-head">
    <h1 class="a-display a-page-title">Foundations</h1>
    <p class="a-page-line">What every Prismata screen is made of, on every platform.</p>
  </header>
  <ul class="a-topics">
    <li v-for="topic in topics" :key="topic.key" class="a-topic pr-frost">
      <div class="a-specimen" :data-topic="topic.key" aria-hidden="true" inert>
        <template v-if="topic.key === 'principles'">
          <span class="a-layers pr-plastic"><span class="a-layers-name">Plastic</span><span class="a-layers-frost pr-frost"><span class="a-layers-name">Frost</span><span class="pr-resin a-pill a-pill-small">Resin</span></span></span>
        </template>
        <template v-else-if="topic.key === 'materials'">
          <span class="pr-plastic a-chip">Plastic</span><span class="pr-frost a-chip">Frost</span><span class="pr-resin a-pill a-pill-small">Resin</span><span class="pr-haze raised a-chip">Haze</span><span class="pr-stone raised a-chip">Stone</span>
        </template>
        <template v-else-if="topic.key === 'colour'">
          <span v-for="p in palettes" :key="p.key" class="pr-resin a-dot"><i :style="{ '--swatch-light': p.light.primary, '--swatch-dark': p.dark.primary }" class="a-swatch-ink" /></span>
        </template>
        <template v-else-if="topic.key === 'typography'">
          <span class="a-display a-aa">Aa</span><span class="a-type-name">Manrope</span><svg viewBox="0 0 24 24" class="a-type-icon"><use :href="root + 'vendor/@prismata/core/assets/icons.svg#search'" /></svg>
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
        <template v-else-if="topic.key === 'tokens'">
          <span class="pr-haze raised a-token"><i class="a-token-swatch" /><code>--pr-primary</code></span>
          <span class="pr-haze raised a-token"><code>--pr-radius</code><span>28px</span></span>
        </template>
      </div>
      <h2 class="a-topic-title"><a class="a-link" :href="root + topic.href">{{ topic.name }}</a></h2>
      <p class="a-topic-line">{{ topic.line }}</p>
    </li>
  </ul>
</template>
