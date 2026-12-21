<script setup>
/* The section rail (design 5, direction A): a Frost panel beside the page,
   listing the current section's pages, the current one on raised Haze
   (static on Frost, R-9). On a phone the same element is the menu: every
   section, then the tools and the evidence, opened from the header. In
   Components each category is a row; on a category's page or one of its
   components' pages, its components are listed under it. */
import { onMounted, ref } from 'vue';
import { usePage } from '../composables/page.js';
import { EVIDENCE, SECTIONS, TOOLS, parentOf } from '../site.js';

const { root, path, section, search } = usePage();
const menu = ref(null);
/* A category's components show under it while the reader is in the category. */
const parent = parentOf(path);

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
  <nav id="site-menu" ref="menu" class="a-rail pr-frost pr-scroll-frost" aria-label="Pages">
    <button
      class="pr-button a-rail-search" type="button" data-search-open aria-haspopup="dialog"
      @click="search.open?.($event.currentTarget)"
    ><span class="pr-button-face">Search</span></button>
    <div
      v-for="group in SECTIONS" :key="group.key" class="a-rail-group"
      :data-current-section="group.key === section?.key ? '' : undefined"
    >
      <h2 :id="`menu-${group.key}`" class="a-rail-heading">{{ group.label }}</h2>
      <ul :aria-labelledby="`menu-${group.key}`">
        <li v-for="page in group.pages" :key="page.path">
          <a
            class="a-rail-row" :class="{ 'pr-haze raised': page.path === path, 'a-rail-open': page === parent && page.children }"
            :href="root + page.path" :aria-current="page.path === path ? 'page' : undefined"
          >{{ page.label }}</a>
          <ul v-if="page.children && page === parent" class="a-rail-children" :aria-label="page.label">
            <li v-for="child in page.children" :key="child.path">
              <a
                class="a-rail-row a-rail-child" :class="{ 'pr-haze raised': child.path === path }" :href="root + child.path"
                :aria-current="child.path === path ? 'page' : undefined"
              >{{ child.label }}</a>
            </li>
          </ul>
        </li>
      </ul>
    </div>
    <div class="a-rail-group a-rail-more" :data-current-section="section ? undefined : ''">
      <h2 id="menu-more" class="a-rail-heading">Tools and evidence</h2>
      <ul aria-labelledby="menu-more">
        <li v-for="[href, label] in [...TOOLS, ...EVIDENCE]" :key="href">
          <a
            class="a-rail-row" :class="{ 'pr-haze raised': href === path }" :href="root + href"
            :aria-current="href === path ? 'page' : undefined"
          >{{ label }}</a>
        </li>
      </ul>
    </div>
  </nav>
</template>
