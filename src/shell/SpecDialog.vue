<script setup>
/* The dialog the interactive pages open: a native modal that enters with
   Haze, leaves with the `dismiss` recipe, keeps focus inside while it does,
   and hands focus back to whatever opened it. */
import { nextTick, onBeforeUnmount, onMounted, reactive, ref } from 'vue';
import { stage } from '../composables/announce.js';

const props = defineProps({
  title: { type: String, required: true },
  /* A body long enough to scroll is a focusable, named region. */
  region: Boolean,
});

const dialog = ref(null);
const closeButton = ref(null);
const shown = reactive({ title: props.title, content: null, code: null, custom: false });
let trigger = null;
let closing = null;
/* What opened the dialog is whatever holds focus, except in Safari, where a
   click does not focus a button and focus would return to nothing. So the
   control last pressed is remembered too. */
let pressed = null;
const remember = (event) => { pressed = event.target.closest?.('button, a[href], [role=button]') ?? null; };
const motion = () => window.PrismataMotion;

async function show({ title = props.title, content = null, code = null, direction } = {}) {
  if (title !== props.title || content || code) Object.assign(shown, { title, content, code, custom: true });
  await nextTick();
  const el = dialog.value;
  trigger = document.activeElement === document.body ? pressed : document.activeElement;
  delete el.dataset.closing;
  motion().direction(el, direction);
  el.showModal();
  closeButton.value.focus();
  motion().play(el, 'haze');
}

function close() {
  const el = dialog.value;
  if (!el.open || closing) return;
  el.dataset.closing = '';
  closing = motion().play(el, 'dismiss').then(() => {
    if (el.open) el.close();
    delete el.dataset.closing;
    closing = null;
  });
}

function onClosed() {
  motion().stop(dialog.value);
  if (trigger?.isConnected) trigger.focus();
}

/* Tab stays inside while the dialog is open, including while it leaves. */
function onTab(event) {
  const stops = [...dialog.value.querySelectorAll(
    'button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]',
  )].filter((el) => el.getClientRects().length);
  const first = stops[0];
  const last = stops[stops.length - 1];
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
}

onMounted(() => {
  stage.show = show;
  document.addEventListener('click', remember, true);
});
onBeforeUnmount(() => document.removeEventListener('click', remember, true));
</script>

<template>
  <dialog
    id="spec-dialog" ref="dialog" aria-labelledby="dialog-title" class="pr-dialog"
    @cancel.prevent="close" @close="onClosed" @keydown.tab="onTab"
  >
    <header>
      <h2 id="dialog-title">{{ shown.title }}</h2>
      <button id="close-dialog" ref="closeButton" aria-label="Close dialog" class="tiny-button" type="button" @click="close">Close</button>
    </header>
    <div
      id="dialog-content" class="pr-dialog-body pr-scroll-frost" :aria-labelledby="region ? 'dialog-title' : undefined"
      :role="region ? 'region' : undefined" :tabindex="region ? 0 : undefined"
    >
      <template v-if="shown.custom">
        <p v-if="shown.content">{{ shown.content }}</p>
        <pre v-if="shown.code">{{ shown.code }}</pre>
      </template>
      <slot v-else />
    </div>
    <footer><button id="done-dialog" class="pr-button primary" type="button" @click="close">Done</button></footer>
  </dialog>
</template>
