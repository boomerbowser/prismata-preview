<script setup>
/* The inspector sheet: a modal dialog that enters from the side and leaves
   the way it came, holding focus until it has gone. */
import { onMounted, ref } from 'vue';
import { play, suite } from '../composables/suite.js';

const drawer = ref(null);
const closeButton = ref(null);
const doneButton = ref(null);
const notes = ref(null);
const extra = ref(false);
let closing = null;

function open() {
  const el = drawer.value;
  window.PrismataMotion.direction(el, 'right');
  delete el.dataset.closing;
  el.showModal();
  closeButton.value.focus();
  play(el, 'drawer-in');
}
function close() {
  const el = drawer.value;
  if (!el.open || closing) return;
  el.dataset.closing = '';
  closing = play(el, 'drawer-out').then(() => {
    el.close();
    delete el.dataset.closing;
    closing = null;
    document.getElementById('suite-drawer-open').focus();
  });
}
function onTab(event) {
  if (event.shiftKey && document.activeElement === closeButton.value) { event.preventDefault(); doneButton.value.focus(); }
  else if (!event.shiftKey && document.activeElement === doneButton.value) { event.preventDefault(); closeButton.value.focus(); }
}
function showNotes(on) {
  extra.value = on;
  if (on) play(notes.value, 'hint-in');
}

onMounted(() => { suite.openDrawer = open; });
</script>

<template>
  <dialog
    id="suite-drawer" ref="drawer" aria-labelledby="suite-drawer-title" class="pr-dialog suite-drawer"
    @cancel.prevent="close" @keydown.tab="onTab"
  >
    <header>
      <h2 id="suite-drawer-title">Material inspector</h2>
      <button id="suite-drawer-close" ref="closeButton" aria-label="Close inspector sheet" class="tiny-button" @click="close">Close</button>
    </header>
    <p>Frost supports the task, Haze protects the reading surface, and the overlay separates the sheet from the rest of the interface.</p>
    <label class="check-line"><input id="suite-inspector-extra" type="checkbox" @change="showNotes($event.target.checked)"> Show material notes</label>
    <p id="suite-inspector-notes" ref="notes" :hidden="!extra">Keep ordinary movement between 5 and 30px. Haze and Stone remain in place.</p>
    <footer><button id="suite-drawer-done" ref="doneButton" class="pr-button primary" @click="close">Done inspecting</button></footer>
  </dialog>
</template>
