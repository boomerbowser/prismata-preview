<script setup>
/* A component category: its name, its line from the catalogue, and every
   component in it on a Frost plate, each as a raised Haze tile holding the
   component at rest, drawn live from core's component model like the
   component's own page. The tile's name is the link; the whole tile takes the
   press. The specimen is a picture here, so it is inert and hidden from
   assistive technology: the name and the line say what it is.

   A tile is smaller than the component page's plate, and many components are
   larger than a tile (a dashboard, a table, a dialog over its scene). Once
   the page has mounted, each specimen is measured, every part it draws
   included, and zoomed down to fit its stage and centred in it, so the whole
   component shows. A component that draws nothing of its own (behaviour
   only) says so. */
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { usePage } from '../composables/page.js';
import ModelSpecimen from '../model/ModelSpecimen.vue';

const { data, root } = usePage();
const { category, components, patterns, icons, base } = data;

const list = ref(null);
const ROOM = 16;
function extent(stage) {
  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  for (const el of stage.querySelectorAll('*')) {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    left = Math.min(left, r.left); right = Math.max(right, r.right);
    top = Math.min(top, r.top); bottom = Math.max(bottom, r.bottom);
  }
  return Number.isFinite(left) ? { left, right, top, bottom } : null;
}
function fit() {
  for (const stage of list.value?.querySelectorAll('.a-category-stage') ?? []) {
    const specimen = stage.firstElementChild;
    if (!specimen) continue;
    specimen.style.zoom = '';
    specimen.style.translate = '';
    const box = extent(stage);
    if (!box) { stage.dataset.empty = ''; continue; }
    delete stage.dataset.empty;
    const room = stage.getBoundingClientRect();
    const fits = (b) => Math.min(1, (room.width - 2 * ROOM) / (b.right - b.left), (room.height - 2 * ROOM) / (b.bottom - b.top));
    /* Zoom is not quite linear where a part sets its own (a chart on a phone): measure again. */
    let zoom = 1;
    let fitted = box;
    for (let pass = 0; pass < 3 && fits(fitted) < 0.999; pass += 1) {
      zoom *= fits(fitted);
      specimen.style.zoom = String(zoom);
      fitted = extent(stage);
    }
    const dx = (room.left + room.right) / 2 - (fitted.left + fitted.right) / 2;
    const dy = (room.top + room.bottom) / 2 - (fitted.top + fitted.bottom) / 2;
    if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) specimen.style.translate = `${dx / (zoom < 1 ? zoom : 1)}px ${dy / (zoom < 1 ? zoom : 1)}px`;
  }
}
let observer = null;
let width = 0;
onMounted(() => {
  fit();
  /* Fit again when the tiles change width (a window resized), not on every change of height. */
  observer = new ResizeObserver(([entry]) => {
    if (Math.round(entry.contentRect.width) !== width) { width = Math.round(entry.contentRect.width); fit(); }
  });
  observer.observe(list.value);
  document.fonts?.ready.then(fit);
});
onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <header class="a-doc-head">
    <h1 class="a-display a-doc-title">{{ category.name }}</h1>
    <p class="a-doc-line">{{ category.description }}</p>
  </header>
  <p class="a-category-count">{{ components.length }} components</p>
  <ul ref="list" class="a-category pr-frost" :aria-label="category.name">
    <li v-for="c in components" :key="c.id" class="a-category-tile pr-haze raised">
      <div class="a-category-stage" aria-hidden="true" inert>
        <ModelSpecimen :component="c.model" :patterns="patterns" :state="c.state" :icons="icons" :base="base" />
      </div>
      <h2 class="a-category-name"><a :href="`${root}components/${c.id}.html`">{{ c.name }}</a></h2>
      <p class="a-category-line">{{ c.summary }}</p>
    </li>
  </ul>
</template>
