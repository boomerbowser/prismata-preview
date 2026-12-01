<script setup>
/* One plate of the specimen book: its heading and one line, a caption with the
   plate number and a link into the chapter that holds the rule, then the
   specimen itself. */
defineProps({
  number: { type: Number, required: true },
  id: { type: String, required: true },
  title: { type: String, required: true },
  lede: { type: String, required: true },
  href: { type: String, required: true },
  link: { type: String, required: true },
  wide: Boolean,
});
</script>

<template>
  <section :id="id" class="plate" :class="{ 'plate-wide': wide }" :aria-labelledby="`${id}-title`">
    <div class="plate-head">
      <h2 :id="`${id}-title`" class="plate-title">{{ title }}</h2>
      <p class="plate-lede">{{ lede }}</p>
      <p class="plate-caption"><span class="plate-numeral">Plate {{ number }}</span><a class="plate-link" :href="href">{{ link }}</a></p>
    </div>
    <div class="plate-body"><slot /></div>
  </section>
</template>
