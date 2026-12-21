<script setup>
/* Platforms (design 5, direction A; 4A): a Frost card for each library, its
   platform, name and status on raised Haze, and a Resin link to its own
   documentation, or a disabled "Coming soon" where it has none yet. The
   status is the installed registry's (tokens/libraries.json). */
import { usePage } from '../composables/page.js';

const { data } = usePage();
</script>

<template>
  <header class="a-page-head">
    <h1 class="a-display a-page-title">Platforms</h1>
    <p class="a-page-line">One design, drawn once in Sketch, built natively on each platform.</p>
  </header>
  <ul class="a-platforms">
    <li v-for="lib in data.libraries" :key="lib.name" class="a-platform pr-frost">
      <div class="a-platform-plate pr-haze raised">
        <h2>{{ lib.on }}</h2>
        <p class="a-platform-name">{{ lib.name }}</p>
        <p class="a-platform-status">{{ lib.status }}</p>
      </div>
      <a v-if="lib.docs" class="pr-button" :href="lib.docs"><span class="pr-button-face">Open the {{ lib.short }} docs</span></a>
      <button v-else class="pr-button" type="button" disabled><span class="pr-button-face">Coming soon</span></button>
    </li>
  </ul>
</template>
