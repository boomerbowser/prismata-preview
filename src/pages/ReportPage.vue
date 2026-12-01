<script setup>
/* Verification and limits: what was checked, how, and what the checks do not
   cover. Every figure is read by the build from a record a check wrote. */
import { usePage } from '../composables/page.js';

const { data } = usePage();
const { tokens, artifact, motion, scenarios } = data;
</script>

<template>
  <h1>Verification and limits</h1>
  <p>Checks executed September 17, 2026. This is evidence about this reference package, not production application readiness or complete WCAG conformance.</p>
  <h2>Executed checks</h2>
  <ul>
    <li>{{ tokens.checks }} solid-pair and bounded composite contrast cases; {{ tokens.failures }} failures. Minimum normal-text result: {{ tokens.minimum }}:1. Essential non-text cases use their separate 3:1 threshold.</li>
    <li>All six palettes in both modes, scene navigation, appearance controls, preference restoration, reduced effects and keyboard dialog focus behavior exercised in the browser.</li>
    <li>Responsive scenes at 320px and 390px, plus final material studies at 320px, checked for page overflow.</li>
    <li>CSS and JSON files actually downloaded through the UI and inspected for the current configuration, both modes and updated material parameters.</li>
    <li>Plastic opacity and inactive fallback, 40px Frost diffusion, and Resin appearance checked.</li>
    <li>Five immutable source specification copies verified against their SHA-256 manifests and the original files. The manifest and the copies are kept in the repository rather than published.</li>
    <li v-if="artifact">{{ artifact.pages }} HTML pages and {{ artifact.links }} local links/assets checked; {{ artifact.errors }} errors.</li>
    <li v-if="motion">Motion 13.4.0 and GSAP 3.15.0: {{ motion.passed }} real-browser contracts passed, {{ motion.failed }} failed, covering all {{ motion.recipes }} recipes and the material signatures.</li>
  </ul>
  <h2>Scope and limitations</h2>
  <p>The contrast model checks Resin/Haze control labels with optical sheen beneath the protective fill, declared solid pairs, foundation combinations, 80%/79% content composites and RGB-corner backdrops with the fixed 20% Resin fill and mode-specific Stone fill and optical sheen. It is not a pixel-level audit of every possible image or layout. Native materials, screen readers, full zoom/assistive workflows, and cross-browser coverage remain adoption checks. Forced-colors rendering was tested in both high-contrast palettes and is recorded in the captures below.</p>
  <p>The HTTP preview was tested. The browser's URL policy blocked a direct file-URL test; no workaround was attempted. The files use relative local assets, but direct-file execution is not claimed as browser-tested.</p>
  <p>The initial native dialog allowed Tab to leave the document for browser chrome. Explicit focus wrapping was added, then containment, Escape and focus return passed. The Harbor light contextual-text and Harbor dark glass extremes were corrected before the final contrast run.</p>
  <h2>Evidence files</h2>
  <ul>
    <li><a href="token-checks.json">Token/composite results</a></li>
    <li><a href="browser-checks.json">Observed browser checks and limitations</a></li>
    <li><a href="export-checks.json">Downloaded export checks</a></li>
    <li><a href="captures/2026-09-17-focus-selection-geometry-header/README.md">Before/after visual captures: focus, selection, geometry and header</a></li>
    <li><a href="captures/2026-09-17-cascade-layers/README.md">Cascade layers: before, after and the caught regression</a></li>
    <li><a href="captures/2026-09-17-headless-core/README.md">Headless core: zero DOM mutation evidence</a></li>
    <li><a href="captures/2026-09-17-rtl-and-reduced-effects/README.md">Right-to-left and reduced transparency, with the contrast regression found and fixed</a></li>
    <li><a href="captures/2026-09-17-forced-colours/README.md">Forced colours, both palettes, with the text-backplate defect found and fixed</a></li>
    <li><a href="frames.json">Visual regression frame set</a></li>
    <li v-if="artifact"><a href="artifact-checks.json">Static artifact checks</a></li>
    <li v-if="motion"><a href="motion-runtime-checks.json">Real-engine motion contracts</a> · <a href="motion-static-checks.json">Static motion contracts</a></li>
  </ul>
  <h2>Browser scenarios</h2>
  <ul>
    <li v-for="scenario in scenarios" :key="scenario">{{ scenario }}</li>
  </ul>
  <h2>Historical captured previews</h2>
  <p>These captures predate the latest Resin/Haze controls and material-driven component choreography. Use the live motion suite for the current rendering.</p>
  <p><a href="../artifacts/prismata-motion.png">Interactive motion collection</a> · <a href="../artifacts/prismata-mirage-chromatic.png">Chromatic Mirage modal</a> · <a href="../artifacts/prismata-named-materials.png">Haze, Stone and Mirage</a> · <a href="../artifacts/prismata-content-blending.png">80% Haze over Resin</a> · <a href="../artifacts/prismata-desktop-dark.png">Desktop dark conversation</a> · <a href="../artifacts/prismata-mobile-light.png">Narrow light conversation</a> · <a href="../artifacts/prismata-material-hierarchy.png">Material studies</a></p>
</template>
