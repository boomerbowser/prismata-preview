<script setup>
/* A component category: its name, its line from the catalogue, and every
   component in it on a Frost plate, each as a raised Haze tile holding the
   component at rest, drawn live from core's component model like the
   component's own page. The tile's name is the link; the whole tile takes the
   press. The specimen is a picture here, so it is inert and hidden from
   assistive technology: the name and the line say what it is. */
import { usePage } from '../composables/page.js';
import ModelSpecimen from '../model/ModelSpecimen.vue';

const { data, root } = usePage();
const { category, components, patterns, icons, base } = data;
</script>

<template>
  <header class="a-doc-head">
    <h1 class="a-display a-doc-title">{{ category.name }}</h1>
    <p class="a-doc-line">{{ category.description }}</p>
  </header>
  <p class="a-category-count">{{ components.length }} components</p>
  <ul class="a-category pr-frost" :aria-label="category.name">
    <li v-for="c in components" :key="c.id" class="a-category-tile pr-haze raised">
      <div class="a-category-stage" aria-hidden="true" inert>
        <ModelSpecimen :component="c.model" :patterns="patterns" :state="c.state" :icons="icons" :base="base" />
      </div>
      <h2 class="a-category-name"><a :href="`${root}components/${c.id}.html`">{{ c.name }}</a></h2>
      <p class="a-category-line">{{ c.summary }}</p>
    </li>
  </ul>
</template>
