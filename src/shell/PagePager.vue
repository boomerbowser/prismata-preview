<script setup>
/* Previous and next, in the site index's reading order. */
import { usePage } from '../composables/page.js';
import { flatPages } from '../site.js';

const { root, path } = usePage();
const order = flatPages();
const at = order.findIndex((page) => page.path === path);
const previous = at > 0 ? order[at - 1] : null;
const next = at >= 0 && at < order.length - 1 ? order[at + 1] : null;
</script>

<template>
  <nav v-if="at >= 0" class="hub-pager" aria-label="Previous and next pages">
    <a v-if="previous" class="hub-pager-link previous" :href="root + previous.path" rel="prev">
      <span class="hub-pager-dir">Previous</span><span>{{ previous.label }}</span>
    </a>
    <a v-if="next" class="hub-pager-link next" :href="root + next.path" rel="next">
      <span class="hub-pager-dir">Next</span><span>{{ next.label }}</span>
    </a>
  </nav>
</template>
