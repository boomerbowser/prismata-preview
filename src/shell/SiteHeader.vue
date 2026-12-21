<script setup>
/* The header (design 5, direction A): a Frost bar, static on Plastic (R-9,
   R-10). The wordmark, the four doors, and Search on Resin. On a phone the
   doors and Search move into the menu, which the Menu button opens. */
import { onMounted, ref } from 'vue';
import { usePage } from '../composables/page.js';
import { SECTIONS } from '../site.js';
import Wordmark from './Wordmark.vue';

const { root, section, menu, search } = usePage();

/* Ctrl rather than ⌘ where there is no Command key. The server cannot know,
   so the page arrives saying ⌘K and is corrected once it has mounted. */
const shortcut = ref('Meta+K');
onMounted(() => {
  if (!/Mac|iPhone|iPad/.test(navigator.platform || '')) shortcut.value = 'Control+K';
});
</script>

<template>
  <header class="a-header pr-frost">
    <Wordmark />
    <nav class="a-doors" aria-label="Sections">
      <a
        v-for="door in SECTIONS" :key="door.key" class="a-door"
        :href="root + door.pages[0].path" :aria-current="door.key === section?.key ? 'true' : undefined"
      >{{ door.label }}</a>
    </nav>
    <button
      class="pr-button a-search" type="button" data-search-open aria-haspopup="dialog"
      :aria-keyshortcuts="shortcut" @click="search.open?.($event.currentTarget)"
    ><span class="pr-button-face">Search</span></button>
    <button
      id="menu-toggle" class="pr-button a-menu-toggle" type="button" :aria-expanded="String(menu.open)"
      aria-controls="site-menu" @click="menu.open = !menu.open"
    ><span class="pr-button-face">{{ menu.open ? 'Close' : 'Menu' }}</span></button>
  </header>
</template>
