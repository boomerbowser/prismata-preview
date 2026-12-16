<script setup>
/* The footer (design 5, direction A): a Frost bar with the wordmark, the
   licence (3A) and four Resin doors. Under them, the tools and the evidence
   (3A) and the version of the library this site was built against. */
import { usePage } from '../composables/page.js';
import { EVIDENCE, LICENCE, REPOSITORY, TOOLS } from '../site.js';
import Wordmark from './Wordmark.vue';

const { root, version, footerLink } = usePage();
const local = (href) => (href.startsWith('http') ? href : root + href);
const DOORS = [
  ['platforms.html', 'Platforms'], ['get-started.html', 'Get started'],
  [REPOSITORY, 'GitHub'], ['https://www.npmjs.com/package/@prismata/core', 'npm'],
];
</script>

<template>
  <footer class="a-footer pr-frost">
    <div class="a-footer-mast">
      <Wordmark />
      <p class="a-footer-line">The design system of Meridian Digital.</p>
      <p class="a-footer-licence">{{ LICENCE }}</p>
    </div>
    <nav class="a-footer-doors" aria-label="More">
      <a v-for="[href, label] in DOORS" :key="label" class="pr-button" :href="local(href)"><span class="pr-button-face">{{ label }}</span></a>
    </nav>
    <div class="a-footer-base">
      <ul>
        <li v-for="[href, label] in [...TOOLS, ...EVIDENCE]" :key="href"><a :href="root + href">{{ label }}</a></li>
        <li v-if="footerLink && !EVIDENCE.some(([href]) => href === footerLink[0])"><a :href="local(footerLink[0])">{{ footerLink[1] }}</a></li>
      </ul>
      <p>Built against <code>@prismata/core</code> {{ version }}.</p>
    </div>
  </footer>
</template>
