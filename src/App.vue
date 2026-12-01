<script setup>
/* One page: the shell every page shares, around the page's own view.
 *
 * Three layouts. `home` is the front page, full width. `wide` is an
 * interactive page that needs the whole container beside the section menu.
 * `doc` is a reading column between the section menu and the on-this-page
 * rail, with previous and next beneath it.
 */
import { computed } from 'vue';
import { providePage } from './composables/page.js';
import { useView } from './composables/view.js';
import PagePager from './shell/PagePager.vue';
import PageRail from './shell/PageRail.vue';
import SearchDialog from './shell/SearchDialog.vue';
import SectionNav from './shell/SectionNav.vue';
import SiteFooter from './shell/SiteFooter.vue';
import SiteHeader from './shell/SiteHeader.vue';

const props = defineProps({ page: { type: Object, required: true } });
const { layout, skip, menu, headings = [] } = providePage(props.page);
const { view, tail } = useView();

/* A page with fewer than three sections has nothing to navigate. */
const rail = headings.length >= 3;
const menuOpen = computed(() => (menu.open ? '' : undefined));
</script>

<template>
  <a class="skip" href="#main">{{ skip }}</a>
  <div class="shell">
    <SiteHeader />
    <main v-if="layout === 'home'" id="main" class="doc-body hub-home"><component :is="view" /></main>
    <div v-else-if="layout === 'wide'" class="site-layout hub-wide" :data-menu-open="menuOpen">
      <SectionNav />
      <main id="main" class="site-main"><component :is="view" /></main>
    </div>
    <div v-else class="site-layout hub-doc" :class="{ 'has-rail': rail }" :data-menu-open="menuOpen">
      <SectionNav />
      <main id="main" class="doc-body"><component :is="view" /><PagePager /></main>
      <PageRail v-if="rail" :headings="headings" />
    </div>
    <SiteFooter />
  </div>
  <SearchDialog />
  <component :is="tail" v-if="tail" />
</template>
