<script setup>
/* The header (design 5, direction A): a Frost bar, static on Plastic (R-9,
   R-10). The wordmark, the four doors, Search, then the reader's appearance:
   the palette menu and the light/dark toggle, both round Resin controls. On a
   phone the doors and Search move into the menu, which the Menu button opens;
   the palette and the appearance stay in the bar.

   The server cannot know the reader's palette or mode, so nothing here that
   the server writes depends on them: the palette button's dot is
   `--pr-primary`, and the toggle draws both glyphs and lets the stylesheet
   show the one the document's mode calls for. The names that do depend on
   them (the labels, the checked palette) are filled in once the page has
   mounted and read the saved record. */
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import { usePage } from '../composables/page.js';
import { effectiveMode, preferences, setPreferences } from '../composables/preferences.js';
import { PALETTES, SECTIONS, SPRITE } from '../site.js';
import Wordmark from './Wordmark.vue';

const { root, section, menu, search } = usePage();

/* Ctrl rather than ⌘ where there is no Command key. The server cannot know,
   so the page arrives saying ⌘K and is corrected once it has mounted. */
const shortcut = ref('Meta+K');

/* ---- Light and dark ------------------------------------------------------ */

const mounted = ref(false);
const dark = computed(() => mounted.value && preferences.mode === 'dark');
/* Choosing the mode the system already shows hands the choice back to the
   system, so the page follows it again (Auto in the Playground). */
function toggleMode() {
  const next = effectiveMode() === 'dark' ? 'light' : 'dark';
  const system = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  setPreferences({ mode: next === system ? 'system' : next });
}

/* ---- The palette menu ---------------------------------------------------- */

const current = computed(() => (mounted.value ? preferences.state?.palette : null));
const currentName = computed(() => PALETTES.find((p) => p.key === current.value)?.name);
const open = ref(false);
const trigger = ref(null);
const list = ref(null);
const items = () => [...(list.value?.querySelectorAll('[role=menuitemradio]') ?? [])];

async function show(focus = 'checked') {
  open.value = true;
  await nextTick();
  const all = items();
  (focus === 'last' ? all.at(-1) : all.find((el) => el.getAttribute('aria-checked') === 'true') || all[0])?.focus();
}
function hide(restore = true) {
  if (!open.value) return;
  open.value = false;
  if (restore) trigger.value?.focus();
}
function choose(key) {
  setPreferences({ palette: key });
  hide();
}
function onTriggerKey(event) {
  if (event.key === 'ArrowDown') { event.preventDefault(); show(); }
  else if (event.key === 'ArrowUp') { event.preventDefault(); show('last'); }
}
/* role=menu: arrows move, Home and End go to the ends, a letter goes to the
   next palette it starts, Escape closes and Tab leaves. */
function onMenuKey(event) {
  const all = items();
  const at = all.indexOf(document.activeElement);
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  if (step) {
    event.preventDefault();
    all[(at + step + all.length) % all.length].focus();
  } else if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault();
    all[event.key === 'Home' ? 0 : all.length - 1].focus();
  } else if (event.key === 'Escape') {
    event.preventDefault();
    hide();
  } else if (event.key === 'Tab') {
    hide(false);
  } else if (/^\p{L}$/u.test(event.key)) {
    const letter = event.key.toLowerCase();
    const order = [...all.slice(at + 1), ...all.slice(0, at + 1)];
    order.find((el) => el.textContent.trim().toLowerCase().startsWith(letter))?.focus();
  }
}
/* A press anywhere outside the menu and its button closes it. */
function onPress(event) {
  if (open.value && !list.value?.contains(event.target) && !trigger.value?.contains(event.target)) hide(false);
}

onMounted(() => {
  if (!/Mac|iPhone|iPad/.test(navigator.platform || '')) shortcut.value = 'Control+K';
  mounted.value = true;
  document.addEventListener('pointerdown', onPress);
});
onBeforeUnmount(() => document.removeEventListener('pointerdown', onPress));
</script>

<template>
  <header class="a-header pr-frost">
    <Wordmark />
    <nav class="a-doors" aria-label="Sections">
      <a
        v-for="door in SECTIONS" :key="door.key" class="a-door"
        :href="root + door.pages[0].path" :aria-current="door.key === section?.key ? 'true' : undefined"
      >{{ door.label }}</a>
    </nav>
    <button
      class="pr-button a-search" type="button" data-search-open aria-haspopup="dialog"
      :aria-keyshortcuts="shortcut" @click="search.open?.($event.currentTarget)"
    ><span class="pr-button-face">Search</span></button>
    <div class="a-appearance">
      <div class="a-palette">
        <button
          ref="trigger" class="pr-button icon-only" type="button" aria-haspopup="menu"
          aria-controls="palette-menu" :aria-expanded="String(open)"
          :aria-label="currentName ? `Palette: ${currentName}` : 'Palette'"
          @click="open ? hide() : show()" @keydown="onTriggerKey"
        ><span class="pr-button-face"><span class="a-palette-dot" aria-hidden="true" /></span></button>
        <div
          v-show="open" id="palette-menu" ref="list" class="a-palette-menu pr-frost" role="menu"
          aria-label="Palette" @keydown="onMenuKey"
        >
          <button
            v-for="p in PALETTES" :key="p.key" class="pr-bare a-palette-row" type="button" role="menuitemradio"
            :aria-checked="String(current === p.key)" tabindex="-1"
            :style="{ '--swatch-light': p.light, '--swatch-dark': p.dark }" @click="choose(p.key)"
          >
            <svg class="a-palette-check" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><use :href="`${root}${SPRITE}#check`" /></svg>
            <i class="a-swatch-ink a-palette-ink" aria-hidden="true" />
            <span>{{ p.name }}</span>
          </button>
        </div>
      </div>
      <button
        class="pr-button icon-only a-mode-toggle" type="button"
        :aria-label="dark ? 'Switch to light appearance' : 'Switch to dark appearance'" @click="toggleMode"
      ><span class="pr-button-face">
        <svg class="a-mode-sun" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><use :href="`${root}${SPRITE}#sun`" /></svg>
        <svg class="a-mode-moon" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><use :href="`${root}${SPRITE}#moon`" /></svg>
      </span></button>
    </div>
    <button
      id="menu-toggle" class="pr-button a-menu-toggle" type="button" :aria-expanded="String(menu.open)"
      aria-controls="site-menu" @click="menu.open = !menu.open"
    ><span class="pr-button-face">{{ menu.open ? 'Close' : 'Menu' }}</span></button>
  </header>
</template>
