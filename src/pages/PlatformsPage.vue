<script setup>
/* Platforms: the libraries that implement Prismata, from the installed
   registry, with the version each has published. */
import { usePage } from '../composables/page.js';

const { root, version, data } = usePage();
</script>

<template>
  <h1>Platforms</h1>
  <p>Prismata is one specification with a library for each platform. A library takes every token, material and motion recipe from <code>@prismata/core</code> and defines none of its own; the bar it has to clear is in <a :href="`${root}docs/adoption.html`">Adoption</a>.</p>
  <h2 id="component-libraries">Component libraries</h2>
  <p>Prismata is implemented for each platform by its own library. This site is built against <code>@prismata/core</code> {{ version }}; each version below is the one its package has published. The list is <code>@prismata/core/libraries</code>.</p>
  <div class="pr-table-scroll">
    <table class="pr-table">
      <thead>
        <tr><th>Platform</th><th>Library</th><th>Status</th><th>Package</th><th>Version</th><th>Documentation</th></tr>
      </thead>
      <tbody>
        <tr v-for="lib in data.libraries" :key="lib.framework">
          <td>{{ lib.framework }}</td>
          <td>{{ lib.name || 'Not yet named' }}</td>
          <td>{{ lib.status }}</td>
          <td><a v-if="lib.package" :href="lib.registry"><code>{{ lib.package }}</code></a><template v-else>Not yet published</template></td>
          <td>{{ lib.version || 'Not published' }}</td>
          <td>
            <a v-if="lib.documentation" :href="lib.documentation">Documentation</a>
            <template v-else-if="lib.repository"><a :href="lib.repository">Repository</a>; no documentation website yet</template>
            <template v-else>Not yet</template>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
