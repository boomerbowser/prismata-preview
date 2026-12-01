/* Start a page in the browser: take over the HTML the build rendered. */
import { createSSRApp } from 'vue';
import App from './App.vue';
import { VIEW } from './composables/view.js';
import { startControls } from './behaviour/controls.js';
import { startFeedback } from './behaviour/feedback.js';
import { installShaders } from './behaviour/shaders.js';
import { startPreferences } from './composables/preferences.js';

export function mount(view, tail = null) {
  const page = JSON.parse(document.getElementById('page-data').textContent);
  const app = createSSRApp(App, { page });
  app.provide(VIEW, { view, tail });
  app.mount(document.body);
  /* Every page wears the reader's saved palette and appearance. */
  startPreferences();
  /* Behaviour that belongs to the document, not to one component, started
     once Vue has taken the page over as the server wrote it: the optical
     shader layer, the control state a stylesheet cannot derive and, where the
     motion runtime is loaded, the motion that follows a control's state. */
  installShaders();
  startControls();
  if (window.PrismataMotion) startFeedback();
  return app;
}
