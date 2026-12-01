<script setup>
/* The footer: every section's pages, the version of the library this site was
   built against, and the page's own source or evidence link. */
import { usePage } from '../composables/page.js';
import { REACT_DOCS, REPOSITORY, SECTIONS } from '../site.js';
import Wordmark from './Wordmark.vue';

const { root, version, footerLink } = usePage();
const local = (href) => (href.startsWith('http') ? href : root + href);
</script>

<template>
  <footer class="site-footer hub-footer">
    <div class="hub-footer-mast">
      <Wordmark />
      <p>The design system for Meridian Digital products.</p>
    </div>
    <div class="hub-footer-columns">
      <div v-for="column in SECTIONS" :key="column.key" class="hub-footer-column">
        <h2 class="hub-footer-heading">{{ column.label }}</h2>
        <ul>
          <li v-for="page in column.pages" :key="page.path"><a :href="root + page.path">{{ page.label }}</a></li>
        </ul>
      </div>
    </div>
    <div class="hub-footer-base">
      <p>Built against <code>@prismata/core</code> {{ version }}. Meridian Digital, Inc.</p>
      <ul class="hub-footer-links">
        <li v-if="footerLink"><a :href="local(footerLink[0])">{{ footerLink[1] }}</a></li>
        <li><a :href="REACT_DOCS">Prismata React documentation</a></li>
        <li><a :href="REPOSITORY">Source on GitHub</a></li>
      </ul>
    </div>
  </footer>
</template>
