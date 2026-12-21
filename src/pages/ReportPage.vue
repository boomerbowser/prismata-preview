<script setup>
/* Verification and limits: what was checked, how, and what the checks do not
   cover. Every figure, scenario and picture is read by the build from a record
   or a frame set a check wrote; nothing on this page is typed from memory. */
import { usePage } from '../composables/page.js';

const { data } = usePage();
const { tokens, artifact, motion, behaviour, frames, previews, capture } = data;
</script>

<template>
  <h1>Verification and limits</h1>
  <p>The build reads these figures from the records the checks write, and the footer names the library they ran against. This is evidence about this site and the library it installs, not production application readiness or complete WCAG conformance.</p>
  <h2>Executed checks</h2>
  <ul>
    <li>{{ tokens.checks }} solid-pair and bounded composite contrast cases; {{ tokens.failures }} failures, last recorded {{ tokens.date }}. Minimum normal-text result: {{ tokens.minimum }}:1. Essential non-text cases use their separate 3:1 threshold.</li>
    <li>{{ behaviour.cases }} things a reader can do, done in a real browser against the built site: search, the header's palette menu and light or dark switch, the palette rail, the motion studies' components, dialog and drawer focus, the narrow menu and a chapter read with scripting off. {{ behaviour.passed }} passed, {{ behaviour.failed }} failed.</li>
    <li>{{ frames.length }} frames of the built site compared pixel for pixel with committed baselines, across both modes, reduced transparency, the opaque setting, forced colours, right-to-left, 390px and a focused control.</li>
    <li>{{ artifact.sources }} immutable source specification copies verified against their SHA-256 manifest. The manifest and the copies are kept in the repository rather than published.</li>
    <li>{{ artifact.pages }} HTML pages and {{ artifact.links }} local links/assets checked; {{ artifact.errors }} errors.</li>
    <li>Motion 13.4.0 and GSAP 3.15.0: {{ motion.passed }} real-browser contracts passed, {{ motion.failed }} failed, covering all {{ motion.recipes }} recipes and the material signatures.</li>
  </ul>
  <h2>Scope and limitations</h2>
  <p>The contrast model checks Resin/Haze control labels with optical sheen beneath the protective fill, declared solid pairs, foundation combinations, 80%/79% content composites and RGB-corner backdrops with the fixed 20% Resin fill and mode-specific Stone fill and optical sheen. It is not a pixel-level audit of every possible image or layout. Native materials, screen readers, full zoom/assistive workflows, and cross-browser coverage remain adoption checks. Forced-colors rendering is held by four frames of the set below and by a check of its own.</p>
  <p>Every browser check runs against the site served over HTTP, in headless Chromium. Opening the files directly from disk is not tested and not claimed.</p>
  <h2>Evidence files</h2>
  <ul>
    <li><a href="token-checks.json">Token/composite results</a></li>
    <li><a href="behaviour-checks.json">What a reader can do: each case and its result</a></li>
    <li><a href="frames.json">Visual regression frame set</a> · <a href="previews.json">Preview set</a></li>
    <li><a href="artifact-checks.json">Static artifact checks</a></li>
    <li><a href="motion-runtime-checks.json">Real-engine motion contracts</a> · <a href="motion-static-checks.json">Static motion contracts</a></li>
  </ul>
  <h2>Browser scenarios</h2>
  <ul>
    <li v-for="name in behaviour.names" :key="name">{{ name }}</li>
  </ul>
  <h2>The frame set, captured</h2>
  <p>Each frame as the current build renders it. A frame exists because some axis of it has broken before, or because a contract says it must not. The version label in these is pinned to 0.0.0 so that a release does not move the frames. <a :href="`captures/${capture}/README.md`">What the capture is and how it was taken</a>.</p>
  <ul>
    <li v-for="frame in frames" :key="frame.id"><a :href="`captures/${capture}/${frame.id}.png`">{{ frame.id }}</a></li>
  </ul>
  <h2>Captured previews</h2>
  <p>Pictures of the current build, taken by the same capture as the frames and compared with nothing. The motion studies are the live rendering.</p>
  <ul>
    <li v-for="preview in previews" :key="preview.id"><a :href="`../artifacts/${preview.id}.png`">{{ preview.shows }}</a></li>
  </ul>
</template>
