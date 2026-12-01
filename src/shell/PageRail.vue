<script setup>
/* On this page: the page's second-level headings, with the one the reader has
   reached marked current. */
import { onBeforeUnmount, onMounted, ref } from 'vue';

const props = defineProps({ headings: { type: Array, required: true } });
const current = ref(null);
let observer = null;

onMounted(() => {
  if (!('IntersectionObserver' in window)) return;
  const targets = props.headings.map(({ id }) => document.getElementById(id)).filter(Boolean);
  if (!targets.length) return;
  let seen = null;
  observer = new IntersectionObserver((records) => {
    for (const record of records) if (record.isIntersecting) seen = record.target.id;
    const passed = targets.filter((heading) => heading.getBoundingClientRect().top < 140);
    current.value = passed.length ? passed[passed.length - 1].id : (seen || targets[0].id);
  }, { rootMargin: '0px 0px -60% 0px' });
  for (const heading of targets) observer.observe(heading);
});
onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <aside class="hub-rail pr-scroll-frost" aria-labelledby="rail-heading">
    <p id="rail-heading" class="hub-rail-heading">On this page</p>
    <ol class="hub-rail-list">
      <li v-for="heading in headings" :key="heading.id">
        <a :href="`#${heading.id}`" :aria-current="current === heading.id ? 'location' : undefined">{{ heading.text }}</a>
      </li>
    </ol>
  </aside>
</template>
