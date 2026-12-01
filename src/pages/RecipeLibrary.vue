<script setup>
/* The recipe library: every motion recipe the library publishes, searchable
   and replayable. The recipes are the installed package's, read from the
   catalogue the motion runtime already loads. */
import { computed, onMounted, ref, shallowRef } from 'vue';
import { play, suite } from '../composables/suite.js';

const recipes = shallowRef([]);
const query = ref('');
const family = ref('all');

const families = computed(() => [...new Set(recipes.value.map((recipe) => recipe.category))]);
const shown = computed(() => {
  const words = query.value.trim().toLowerCase();
  return new Set(recipes.value.filter((recipe) => (family.value === 'all' || recipe.category === family.value)
    && `${recipe.label} ${recipe.id} ${recipe.use}`.toLowerCase().includes(words)).map((recipe) => recipe.id));
});
const count = computed(() => (recipes.value.length ? `${shown.value.size} of ${recipes.value.length} recipes shown.` : ''));

async function replay(recipe, button) {
  const specimen = button.closest('.recipe-card').querySelector('.recipe-specimen');
  /* A continuous recipe repeats for as long as work is pending, and here no
     work is: it is shown for two cycles and stopped, because nothing on this
     site moves at rest. */
  if (recipe.loop) {
    const running = play(specimen, recipe.id);
    const speed = Number(getComputedStyle(document.documentElement).getPropertyValue('--pr-motion-speed')) || 1;
    setTimeout(() => window.PrismataMotion.stop(specimen), (recipe.duration * 2) / speed);
    await running;
    suite.live = `${recipe.label}: played for two cycles and stopped.`;
    return;
  }
  const outcome = await play(specimen, recipe.id);
  suite.live = `${recipe.label}: ${outcome.status}.`;
}

onMounted(() => { recipes.value = window.PRISMATA_MOTION_RECIPES || []; });
</script>

<template>
<section aria-labelledby="recipe-title" class="section" id="recipe-library"><div class="section-heading"><div><h2 id="recipe-title">A recipe for each kind of change.</h2><p>Search and replay the component motion vocabulary. Recipes animate appearance; the live components above demonstrate the associated behavior.</p></div></div><div class="suite-filter"><label for="recipe-search">Find a recipe<span class="pr-field-shell"><input class="pr-input" id="recipe-search" placeholder="Try tooltip, validation, or message" type="search" @input="query = $event.target.value"/><span aria-hidden="true" class="pr-indicator" data-kind="field"></span></span></label><label for="recipe-category">Component family<span class="pr-field-shell"><select class="pr-input" id="recipe-category" @change="family = $event.target.value"><option value="all">All families</option><option v-for="name in families" :key="name" :value="name">{{ name }}</option></select><span aria-hidden="true" class="pr-indicator" data-kind="field"></span></span></label></div><p id="recipe-count" role="status">{{ count }}</p><div class="recipe-grid" id="recipe-grid"><article v-for="recipe in recipes" :key="recipe.id" class="recipe-card" :data-recipe="recipe.id" :data-family="recipe.category" :hidden="!shown.has(recipe.id)"><div class="recipe-stage"><div class="recipe-specimen" :class="`pr-${recipe.material}`" :data-material="recipe.material">{{ recipe.label }}</div></div><div class="recipe-info"><h3>{{ recipe.label }}</h3><p class="recipe-meta">{{ recipe.material }} · {{ recipe.signature }} · {{ recipe.duration }}ms at 1×</p><p>{{ recipe.use }}{{ recipe.travelException ? ` Extended travel: ${recipe.travelException}` : '' }}</p><button class="pr-button secondary" type="button" :aria-label="`Replay recipe ${recipe.label}`" @click="replay(recipe, $event.currentTarget)">Replay</button></div></article></div></section>
</template>
