<script setup>
/* Get started (design 5, direction A): three steps, then three doors. The
   code sits on raised Haze in a Frost frame with a Copy button (Resin on
   Frost); the doors are links, so each is Resin (interactive, R-9). */
import { announce } from '../composables/announce.js';
import { usePage } from '../composables/page.js';

const { root, data } = usePage();
const INSTALL = 'npm install @prismata/core@next @prismata/react@alpha';
const WRAP = '<PrismataProvider palette="graphite" mode="dark">';
const DOORS = [
  ['foundations.html', 'Read the foundations', 'Materials, colour, type, depth and motion.'],
  ['docs/components.html', 'Browse the components', 'Every component, its states and where it runs.'],
  ['platforms.html', 'See the platforms', 'Which library carries Prismata where.'],
];
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    announce('Copied.');
  } catch { announce('The browser did not allow copying.'); }
}
</script>

<template>
  <header class="a-page-head">
    <h1 class="a-display a-page-title">Get started</h1>
    <p class="a-page-line">Three steps, on the web today.</p>
  </header>
  <ol class="a-steps">
    <li class="a-step">
      <h2>Pick your platform</h2>
      <p>Each library carries the same design. Prismata React is out now, as an alpha.</p>
      <div class="a-step-platforms">
        <a
          v-for="lib in data.libraries" :key="lib.name" class="pr-button quiet"
          :href="lib.docs || undefined" :aria-disabled="lib.docs ? undefined : 'true'"
          :aria-current="lib.docs ? 'true' : undefined" :data-prismata-state="lib.docs ? 'dipped' : undefined"
        ><span class="pr-button-face">{{ lib.short }}</span><span v-if="!lib.docs" class="visually-hidden">, coming soon</span></a>
      </div>
    </li>
    <li class="a-step">
      <h2>Install it</h2>
      <p>The core package holds the record; the library draws it.</p>
      <div class="a-code pr-frost">
        <pre class="pr-haze raised"><code>{{ INSTALL }}</code></pre>
        <button class="pr-button" type="button" @click="copy(INSTALL)"><span class="pr-button-face">Copy</span></button>
      </div>
    </li>
    <li class="a-step">
      <h2>Wrap your app</h2>
      <p>The provider sets the palette, the mode and the overlay for everything inside it.</p>
      <div class="a-code pr-frost">
        <pre class="pr-haze raised"><code>{{ WRAP }}</code></pre>
        <button class="pr-button" type="button" @click="copy(WRAP)"><span class="pr-button-face">Copy</span></button>
      </div>
    </li>
  </ol>
  <nav class="a-next pr-frost" aria-label="Next">
    <a v-for="[href, title, line] in DOORS" :key="href" class="pr-button a-next-door" :href="root + href">
      <span class="a-next-title">{{ title }}</span><span class="a-next-line">{{ line }}</span>
    </a>
  </nav>
</template>
