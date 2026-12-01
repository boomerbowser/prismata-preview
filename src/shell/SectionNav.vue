<script setup>
/* The section menu: Home and the Playground, then every section's pages, so
   the narrow layout's menu (this same element, opened from the header)
   reaches the whole site. */
import { onMounted, ref } from 'vue';
import { usePage } from '../composables/page.js';
import { SECTIONS } from '../site.js';

const { root, path, section } = usePage();
const menu = ref(null);

/* The menu lists the whole site, so the current page can sit below its fold:
   bring it into the menu's own view, at once, without moving the page. */
onMounted(() => {
  const el = menu.value;
  const current = el?.querySelector('[aria-current=page]');
  if (!current || el.scrollHeight <= el.clientHeight) return;
  const offset = current.getBoundingClientRect().top - el.getBoundingClientRect().top;
  if (offset > el.clientHeight - 80) el.scrollTop = offset - el.clientHeight / 3;
});
</script>

<template>
  <nav id="site-menu" ref="menu" class="site-menu pr-frost pr-scroll-frost" aria-label="Pages">
    <div class="menu-section menu-start">
      <div class="menu-group">
        <a class="pr-nav-item menu-item" :href="`${root}index.html`">Home</a>
        <a
          class="pr-nav-item menu-item" :href="`${root}playground.html`"
          :aria-current="path === 'playground.html' ? 'page' : undefined"
        >Playground</a>
      </div>
    </div>
    <div
      v-for="group in SECTIONS" :key="group.key" class="menu-section"
      :data-current-section="group.key === section?.key ? '' : undefined"
    >
      <h2 :id="`menu-${group.key}`" class="menu-heading">{{ group.label }}</h2>
      <div class="menu-group" role="group" :aria-labelledby="`menu-${group.key}`">
        <a
          v-for="page in group.pages" :key="page.path" class="pr-nav-item menu-item" :href="root + page.path"
          :aria-current="page.path === path ? 'page' : undefined"
        >{{ page.label }}</a>
      </div>
    </div>
  </nav>
</template>
