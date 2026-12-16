<script setup>
/* The wordmark, as the boards set it: the name in the title face, no mark. */
import { usePage } from '../composables/page.js';

const { root } = usePage();
</script>

<template>
  <a class="wordmark" :href="`${root}index.html`" aria-label="Prismata, home"><span class="wordmark-name">Prismata</span></a>
</template>
