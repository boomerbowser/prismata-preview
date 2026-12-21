<script setup>
/* Studies (Meridian, 20 December 2026): at the end of each Foundations page, live examples of
   what the page describes, drawn with core's own classes and nothing else. Each study is a
   Frost frame (Haze and Stone sit on Frost only inside a frame, R-9 and R-10). The examples
   are pictures: inert and out of the tab order, except where the study is to try the thing
   (motion's buttons). */
const props = defineProps({ topic: { type: String, required: true }, data: { type: Object, default: () => ({}) } });
const sprite = (name) => `../vendor/@prismata/core/assets/icons.svg#${name}`;
const OVERLAYS = ['glimmer', 'reverie', 'oasis', 'aura', 'sky'];
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const LEVELS = [
  ['float', 4, 'Floats', 'A control: Resin, lifted off what it sits on'],
  ['panel', 3, 'Panel', 'A Frost panel over the page'],
  ['content', 2, 'Raised', 'What you read: raised Haze'],
  ['flat', 1, 'The page', 'Plastic, the ground everything sits on'],
  ['dipped', 0, 'Sinks in', 'Where you type: a dipped well'],
];
/* the atmosphere study draws the same Plastic at three settings */
const atmosphere = [15, 50, 100];
</script>

<template>
  <section class="a-studies" aria-labelledby="studies">
    <h2 id="studies">Studies</h2>

    <div v-if="topic === 'principles'" class="a-study-grid">
      <figure class="a-study pr-frost">
        <div class="a-study-stage" aria-hidden="true" inert>
          <div class="a-study-plastic pr-plastic"><div class="a-study-panel pr-frost"><button class="pr-button primary" type="button" tabindex="-1"><span class="pr-button-face">Resin control</span></button></div></div>
        </div>
        <figcaption><h3>Plastic, Frost, Resin</h3><p>Every screen stacks the same three: the page is Plastic, a panel is Frost, and a control floats in Resin.</p></figcaption>
      </figure>
      <figure class="a-study pr-frost">
        <div class="a-study-stage" aria-hidden="true" inert>
          <div class="a-study-read pr-haze raised"><strong>Crisp on soft</strong><span>Text stays sharp on a feathered reading surface.</span></div>
        </div>
        <figcaption><h3>Content on its own surface</h3><p>What you read sits on raised Haze inside a frame, never straight on glass.</p></figcaption>
      </figure>
      <figure class="a-study pr-frost">
        <div class="a-study-stage" aria-hidden="true" inert>
          <button class="pr-button" type="button" tabindex="-1"><span class="pr-button-face">Pointer</span></button>
          <button class="pr-button" type="button" tabindex="-1" data-prismata-state="focus"><span class="pr-button-face">Keyboard</span></button>
        </div>
        <figcaption><h3>Focus shows from the keyboard</h3><p>The ring appears for keyboard and programmatic focus only. A click leaves no ring behind.</p></figcaption>
      </figure>
      <figure class="a-study pr-frost">
        <div class="a-study-stage" aria-hidden="true" inert>
          <button class="pr-button icon-only" type="button" tabindex="-1" aria-label="Add"><span class="pr-button-face"><svg viewBox="0 0 24 24" class="a-study-icon"><use :href="sprite('plus')" /></svg></span></button>
          <span class="a-study-measure">44pt and up</span>
        </div>
        <figcaption><h3>Targets you can hit</h3><p>Every control is at least 44pt across, whatever it draws inside.</p></figcaption>
      </figure>
    </div>

    <div v-else-if="topic === 'materials'" class="a-study-grid">
      <figure class="a-study pr-frost a-study-wide">
        <div class="a-study-stage" aria-hidden="true" inert>
          <span class="a-study-chip pr-plastic">Plastic</span>
          <span class="a-study-chip a-study-frost pr-frost">Frost</span>
          <span class="a-study-chip pr-resin">Resin</span>
          <span class="a-study-chip pr-haze raised">Haze</span>
          <span class="a-study-chip pr-stone raised">Stone</span>
        </div>
        <figcaption><h3>The five materials</h3><p>Plastic is the page, Frost a panel, Resin a control. Haze carries what you read and Stone protects a label.</p></figcaption>
      </figure>
      <figure class="a-study pr-frost a-study-wide">
        <div class="a-study-stage" aria-hidden="true" inert>
          <span class="a-study-plate pr-haze raised">Raised</span>
          <span class="a-study-plate pr-haze dipped">Dipped</span>
        </div>
        <figcaption><h3>Haze, raised and dipped</h3><p>Raised to read; dipped where something goes in.</p></figcaption>
      </figure>
      <figure class="a-study pr-frost a-study-wide">
        <div class="a-study-stage a-study-overlays" aria-hidden="true" inert>
          <div v-for="name in OVERLAYS" :key="name" class="a-study-overlay" :data-prismata-overlay="name">
            <div class="a-study-scene pr-plastic"><span class="a-study-disc" /><span class="a-study-disc two" /><div class="pr-overlay" /></div>
            <span class="a-study-name">{{ capital(name) }}</span>
          </div>
        </div>
        <figcaption><h3>Overlays</h3><p>The five overlays a modal draws over its scene. Glimmer is the default; a product may choose another.</p></figcaption>
      </figure>
    </div>

    <div v-else-if="topic === 'colour'" class="a-study-grid">
      <figure class="a-study pr-frost a-study-wide">
        <div class="a-study-stage a-study-palettes" aria-hidden="true" inert>
          <div v-for="p in data.palettes" :key="p.key" class="a-study-palette">
            <span class="a-study-swatches">
              <i v-for="c in p.light" :key="'l' + c" :style="{ background: c }" />
            </span>
            <span class="a-study-swatches dark">
              <i v-for="c in p.dark" :key="'d' + c" :style="{ background: c }" />
            </span>
            <span class="a-study-name">{{ p.name }}</span>
          </div>
        </div>
        <figcaption><h3>Eight palettes</h3><p>Each palette's action, companion and decorative colours, in light (top) and dark.</p></figcaption>
      </figure>
      <figure class="a-study pr-frost a-study-wide">
        <div class="a-study-stage" aria-hidden="true" inert>
          <div v-for="level in atmosphere" :key="level" class="a-study-atmosphere">
            <div class="a-study-scene pr-plastic" :style="{ '--pr-atmosphere-level': level / 100 }" />
            <span class="a-study-name">{{ level }}</span>
          </div>
        </div>
        <figcaption><h3>Atmosphere</h3><p>How much of the palette colours the page, from 15 to 100. The boards draw 100.</p></figcaption>
      </figure>
    </div>

    <div v-else-if="topic === 'typography'" class="a-study-grid">
      <figure class="a-study pr-frost a-study-wide">
        <div class="a-study-stage a-study-type" aria-hidden="true" inert>
          <div v-for="t in data.type" :key="t.role" class="a-study-type-row">
            <span class="a-study-type-sample" :style="{ fontSize: t.size + 'px', lineHeight: t.leading }">{{ capital(t.role) }}</span>
            <span class="a-study-measure">{{ t.size }}pt, {{ t.leading }}</span>
          </div>
        </div>
        <figcaption><h3>The type scale</h3><p>Manrope in six steps, from caption to display.</p></figcaption>
      </figure>
      <figure class="a-study pr-frost a-study-wide">
        <div class="a-study-stage a-study-icons" aria-hidden="true" inert>
          <span v-for="name in ['search', 'check', 'close', 'copy', 'share', 'filter']" :key="name" class="a-study-icon-cell">
            <svg viewBox="0 0 24 24" class="a-study-icon"><use :href="sprite(name)" /></svg>
            <span class="a-study-measure">{{ name }}</span>
          </span>
        </div>
        <figcaption><h3>Icons</h3><p>Prismata's own icons: one 24px grid, 2px strokes, round caps, in the colour of the text beside them.</p></figcaption>
      </figure>
    </div>

    <div v-else-if="topic === 'elevation'" class="a-study-grid">
      <figure class="a-study pr-frost a-study-wide">
        <div class="a-study-stage a-study-levels" aria-hidden="true" inert>
          <div v-for="[level, n, word, what] in LEVELS" :key="level" class="a-study-level">
            <span class="a-elev" :data-step="n"><i /><i /><i /></span>
            <span class="a-study-level-example">
              <button v-if="level === 'float'" class="pr-button" type="button" tabindex="-1"><span class="pr-button-face">Control</span></button>
              <span v-else-if="level === 'panel'" class="a-study-chip a-study-frost pr-frost">Panel</span>
              <span v-else-if="level === 'content'" class="a-study-chip pr-haze raised">Content</span>
              <span v-else-if="level === 'flat'" class="a-study-chip pr-plastic">Page</span>
              <span v-else class="pr-field-shell"><input class="pr-input" type="text" value="Type here" readonly tabindex="-1"></span>
            </span>
            <span class="a-study-level-text"><strong>{{ word }}</strong><span>{{ what }}</span></span>
          </div>
        </div>
        <figcaption><h3>Five levels</h3><p>From the dipped well to the floating control, each part sits at one level and keeps it.</p></figcaption>
      </figure>
      <figure class="a-study pr-frost a-study-wide">
        <div class="a-study-stage" aria-hidden="true" inert>
          <button class="pr-button" type="button" tabindex="-1" data-prismata-state="convex"><span class="pr-button-face">Swells</span></button>
          <button class="pr-button" type="button" tabindex="-1" data-prismata-state="dipped"><span class="pr-button-face">Sinks</span></button>
        </div>
        <figcaption><h3>States bend the material</h3><p>Hover swells a control and a press sinks it, from the same level.</p></figcaption>
      </figure>
    </div>

    <div v-else-if="topic === 'spacing'" class="a-study-grid">
      <figure class="a-study pr-frost">
        <div class="a-study-stage" aria-hidden="true" inert>
          <div class="a-study-nest pr-frost"><span class="a-study-plate pr-haze raised">16pt in</span></div>
        </div>
        <figcaption><h3>The nest floor</h3><p>A surface inside another keeps at least 16pt from its edges.</p></figcaption>
      </figure>
      <figure class="a-study pr-frost">
        <div class="a-study-stage a-study-gap" aria-hidden="true" inert>
          <span class="a-study-plate pr-haze raised">One</span>
          <span class="a-study-plate pr-haze raised">Two</span>
        </div>
        <figcaption><h3>Room between</h3><p>Neighbours keep 16pt between them, so no edge crowds another.</p></figcaption>
      </figure>
      <figure class="a-study pr-frost a-study-wide">
        <div class="a-study-stage" aria-hidden="true" inert>
          <button class="pr-button" type="button" tabindex="-1"><span class="pr-button-face">24pt each side</span></button>
        </div>
        <figcaption><h3>Inside a control</h3><p>A label keeps 24pt from a button's ends, and sits centred top to bottom.</p></figcaption>
      </figure>
    </div>

    <div v-else-if="topic === 'motion'" class="a-study-grid">
      <figure class="a-study pr-frost">
        <div class="a-study-stage">
          <button class="pr-button" type="button"><span class="pr-button-face">Hover me</span></button>
          <button class="pr-button primary" type="button"><span class="pr-button-face">Press me</span></button>
        </div>
        <figcaption><h3>Try a press</h3><p>A hover swells the button and a press sinks it, slowly enough to see. Both buttons are live.</p></figcaption>
      </figure>
      <figure class="a-study pr-frost">
        <div class="a-study-stage" aria-hidden="true" inert>
          <button class="pr-button" type="button" tabindex="-1" aria-busy="true"><span class="pr-loading-ring" /><span class="pr-button-face">Saving</span></button>
        </div>
        <figcaption><h3>Held while it works</h3><p>A busy button keeps its place, turns its ring once every 1.2 seconds and holds still under reduced motion.</p></figcaption>
      </figure>
      <figure class="a-study pr-frost a-study-wide">
        <div class="a-study-stage" aria-hidden="true" inert>
          <div class="pr-skeleton a-study-skeleton"><span class="pr-skeleton-item" /><span class="pr-skeleton-item short" /></div>
        </div>
        <figcaption><h3>Loading content</h3><p>One glint crosses the whole group, not one per shape.</p></figcaption>
      </figure>
    </div>
  </section>
</template>
