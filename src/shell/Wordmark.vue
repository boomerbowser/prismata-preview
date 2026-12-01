<script setup>
import { usePage } from '../composables/page.js';
import { SPRITE } from '../site.js';

const { root } = usePage();
</script>

<template>
  <a class="wordmark" :href="`${root}index.html`" aria-label="Prismata, home">
    <span class="mark" aria-hidden="true">
      <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><use :href="`${root}${SPRITE}#prismata`" /></svg>
    </span>
    <span class="wordmark-name">prismata</span>
  </a>
</template>
