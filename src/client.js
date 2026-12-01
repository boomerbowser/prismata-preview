/* Start a page in the browser: take over the HTML the build rendered. */
import { createSSRApp } from 'vue';
import App from './App.vue';
import { VIEW } from './composables/view.js';
import { startPreferences } from './composables/preferences.js';

export function mount(view, tail = null) {
  const page = JSON.parse(document.getElementById('page-data').textContent);
  const app = createSSRApp(App, { page });
  app.provide(VIEW, { view, tail });
  app.mount(document.body);
  /* Every page wears the reader's saved palette and appearance. */
  startPreferences();
  return app;
}
