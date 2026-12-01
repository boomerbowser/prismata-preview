<script setup>
/* Search: a dialog over every page and every second-level heading the build
   found. The results are a listbox the arrow keys move through, and focus
   stays in the field. */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { usePage } from '../composables/page.js';

const { root, search } = usePage();
const dialog = ref(null);
const input = ref(null);
const list = ref(null);
const query = ref('');
const active = ref(-1);
const opened = ref(false);
let index = [];
let opener = null;

function score(entry, words) {
  const title = entry.t.toLowerCase();
  const where = entry.s.toLowerCase();
  let total = 0;
  for (const word of words) {
    if (title.startsWith(word)) total += 6;
    else if (title.includes(` ${word}`)) total += 4;
    else if (title.includes(word)) total += 2;
    else if (where.includes(word)) total += 1;
    else return 0;
  }
  return total + (entry.k === 'page' ? 2 : 0);
}

/* With nothing typed, every page; otherwise the twelve best matches. */
const found = computed(() => {
  if (!opened.value) return [];
  const words = query.value.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return index.filter((entry) => entry.k === 'page');
  return index.map((entry) => [score(entry, words), entry]).filter(([points]) => points > 0)
    .sort((a, b) => b[0] - a[0]).slice(0, 12).map(([, entry]) => entry);
});

watch(found, (results) => { active.value = results.length ? 0 : -1; });
watch(active, async (at) => {
  await nextTick();
  if (at >= 0) list.value?.children[at]?.scrollIntoView({ block: 'nearest' });
});

function open(from) {
  index = window.PRISMATA_SEARCH || [];
  if (!index.length) return;
  opener = from || document.activeElement;
  query.value = '';
  input.value.value = '';
  opened.value = true;
  if (!dialog.value.open) dialog.value.showModal();
  input.value.focus();
}
const close = () => dialog.value.close();

function onKey(event) {
  const count = found.value.length;
  if (event.key === 'ArrowDown' && count) {
    event.preventDefault();
    active.value = (active.value + 1) % count;
  } else if (event.key === 'ArrowUp' && count) {
    event.preventDefault();
    active.value = (active.value - 1 + count) % count;
  } else if (event.key === 'Enter') {
    event.preventDefault();
    const chosen = found.value[active.value];
    if (chosen) location.href = root + chosen.p;
  }
}

function onShortcut(event) {
  const field = document.activeElement;
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    if (dialog.value.open) close(); else open();
  } else if (event.key === '/' && !dialog.value.open && !/input|textarea|select/i.test(field.tagName)
    && !field.isContentEditable) {
    event.preventDefault();
    open();
  }
}

onMounted(() => {
  search.open = open;
  document.addEventListener('keydown', onShortcut);
});
onBeforeUnmount(() => document.removeEventListener('keydown', onShortcut));
</script>

<template>
  <dialog
    ref="dialog" class="pr-dialog hub-search" aria-labelledby="hub-search-title" data-search
    @click.self="close" @close="opener?.focus?.()"
  >
    <form method="dialog" class="hub-search-form" role="search">
      <h2 id="hub-search-title" class="hub-search-title">Search Prismata</h2>
      <div class="pr-field-shell hub-search-field">
        <input
          id="hub-search-input" ref="input" class="pr-input" type="search" name="q"
          autocomplete="off" placeholder="A page, a section or a term" aria-describedby="hub-search-hint"
          aria-controls="hub-search-results" aria-autocomplete="list"
          :aria-activedescendant="active >= 0 ? `hub-search-option-${active}` : undefined" @input="query = $event.target.value" @keydown="onKey"
        >
      </div>
      <p id="hub-search-hint" class="hub-search-hint">Arrow keys move through the results; Enter opens one.</p>
      <ul id="hub-search-results" ref="list" class="hub-search-results" role="listbox" aria-label="Results">
        <li
          v-for="(entry, i) in found" :id="`hub-search-option-${i}`" :key="entry.p" role="option"
          :aria-selected="String(i === active)"
        >
          <a :href="root + entry.p" tabindex="-1" @click="close">
            <span class="hub-result-title">{{ entry.t }}</span>
            <span class="hub-result-where">{{ entry.k === 'page' ? entry.s : `In ${entry.s}` }}</span>
          </a>
        </li>
      </ul>
      <p class="hub-search-empty" :hidden="!opened || found.length > 0">Nothing matches. Try a material, a component or a token name.</p>
    </form>
  </dialog>
</template>
