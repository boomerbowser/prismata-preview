<script setup>
/* Runtime checks: the motion contracts, run here on the real engines. This is
   runtime verification, not accessibility or cross-browser certification. */
import { ref } from 'vue';
import { runContracts } from './contracts.js';

const running = ref(false);
const results = ref('Not run.');
async function run() {
  running.value = true;
  try {
    /* Kept where a check that drives this page can read the outcome. */
    window.PRISMATA_CONTRACTS = await runContracts((text) => { results.value = text; });
  } finally {
    running.value = false;
  }
}
</script>

<template>
  <h1>Real engine contract checks</h1>
  <p>Exercises the installed Motion and GSAP bundle in this browser. No fake animation engine is used. This is runtime verification, not full accessibility or cross-browser certification.</p>
  <button id="run" class="pr-button" type="button" :disabled="running" @click="run">Run runtime checks</button>
  <pre id="results" class="contract-results" role="status">{{ results }}</pre>
  <div id="fixtures" class="contract-fixtures" aria-hidden="true" />
</template>
