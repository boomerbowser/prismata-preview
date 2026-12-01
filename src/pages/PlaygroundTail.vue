<script setup>
import { stage } from '../composables/announce.js';
import SpecDialog from '../shell/SpecDialog.vue';
</script>

<template>
  <SpecDialog title="A quiet place to decide." region />
  <p id="announcement" aria-live="polite" class="screen-reader" role="status">{{ stage.announcement }}</p>
</template>
