<script setup>
/* The header: the wordmark, one tab for each section, search, the Playground
   and, on a narrow screen, the button that opens the section menu. */
import { onMounted, ref } from 'vue';
import { usePage } from '../composables/page.js';
import { SECTIONS } from '../site.js';
import Wordmark from './Wordmark.vue';

const { root, path, section, menu, search } = usePage();

/* Ctrl rather than ⌘ where there is no Command key. The server cannot know,
   so the page arrives saying ⌘K and is corrected once it has mounted. */
const shortcut = ref('⌘K');
onMounted(() => {
  if (!/Mac|iPhone|iPad/.test(navigator.platform || '')) shortcut.value = 'Ctrl K';
});
</script>

<template>
  <header class="hub-header pr-frost">
    <div class="hub-header-inner">
      <Wordmark />
      <nav class="hub-tabs pr-scroll-frost pr-scroll-x" aria-label="Sections">
        <a
          v-for="tab in SECTIONS" :key="tab.key" class="pr-nav-item hub-tab"
          :href="root + tab.pages[0].path" :aria-current="tab.key === section?.key ? 'true' : undefined"
        >{{ tab.label }}</a>
      </nav>
      <div class="hub-actions">
        <button
          class="pr-nav-item hub-search-open" type="button" data-search-open aria-haspopup="dialog"
          aria-keyshortcuts="Meta+K Control+K" @click="search.open?.($event.currentTarget)"
        >
          <svg
            class="hub-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"
          ><path d="m21 21-4.34-4.34" /><circle cx="11" cy="11" r="8" /></svg>
          <span class="hub-search-label">Search</span>
          <kbd class="hub-kbd" aria-hidden="true">{{ shortcut }}</kbd>
        </button>
        <a
          class="pr-button primary hub-playground" :href="`${root}playground.html`"
          :aria-current="path === 'playground.html' ? 'page' : undefined"
        >Playground</a>
        <button
          id="menu-toggle" class="pr-control menu-toggle" type="button" :aria-expanded="String(menu.open)"
          aria-controls="site-menu" @click="menu.open = !menu.open"
        >Menu</button>
      </div>
    </div>
  </header>
</template>
