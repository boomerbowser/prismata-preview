<script setup>
/* One page: the shell every page shares, around the page's own view
 * (design 5, direction A).
 *
 * Plastic is the ground. The Frost header sits on it, then the page, then the
 * Frost footer. Three layouts. `home` is the front page, full width. `wide` is
 * a tool that needs the whole container beside the rail. `doc` is a reading
 * column beside the rail, with previous and next beneath it, and on a wide
 * screen the page's own headings on the right.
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
const { layout, kind, skip, menu, headings = [] } = providePage(props.page);
const { view, tail } = useView();

/* A page with fewer than three sections has nothing to navigate. */
const rail = headings.length >= 3;
const menuOpen = computed(() => (menu.open ? '' : undefined));
</script>

<template>
  <a class="skip" href="#main">{{ skip }}</a>
  <div class="a-page pr-plastic" :data-layout="layout" :data-menu-open="menuOpen">
    <SiteHeader />
    <div class="a-body" :class="[`a-layout-${layout}`, { 'has-rail': layout === 'doc' && rail }]">
      <SectionNav />
      <main id="main" class="a-main" :class="{ 'doc-body': (layout === 'doc' && kind !== 'component' && kind !== 'category') || layout === 'wide' }"><component :is="view" /><PagePager v-if="layout === 'doc'" /></main>
      <PageRail v-if="layout === 'doc' && rail" :headings="headings" />
    </div>
    <SiteFooter />
  </div>
  <SearchDialog />
  <component :is="tail" v-if="tail" />
</template>
