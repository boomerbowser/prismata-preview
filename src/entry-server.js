/* Render a page to HTML. Run by tools/build.mjs, once for every page. */
import { createSSRApp } from 'vue';
import { renderToString } from 'vue/server-renderer';
import App from './App.vue';
import { SPEC_HTML, VIEW } from './composables/view.js';
import CategoryPage from './pages/CategoryPage.vue';
import ComponentPage from './pages/ComponentPage.vue';
import ContractsPage from './pages/ContractsPage.vue';
import FoundationsPage from './pages/FoundationsPage.vue';
import GetStartedPage from './pages/GetStartedPage.vue';
import HomePage from './pages/HomePage.vue';
import MotionPage from './pages/MotionPage.vue';
import MotionTail from './pages/MotionTail.vue';
import PlaygroundPage from './pages/PlaygroundPage.vue';
import PlaygroundTail from './pages/PlaygroundTail.vue';
import PlatformsPage from './pages/PlatformsPage.vue';
import ReportPage from './pages/ReportPage.vue';
import SpecPage from './pages/SpecPage.js';

export { FIRST_PAINT } from './composables/preferences.js';
export { SECTIONS, UNSECTIONED, CORE, DESCRIPTION, SITE_DEFAULTS, LIBRARIES, rootOf, sectionOf } from './site.js';

const VIEWS = {
  spec: { view: SpecPage },
  home: { view: HomePage },
  platforms: { view: PlatformsPage },
  foundations: { view: FoundationsPage },
  start: { view: GetStartedPage },
  component: { view: ComponentPage },
  category: { view: CategoryPage },
  playground: { view: PlaygroundPage, tail: PlaygroundTail },
  motion: { view: MotionPage, tail: MotionTail },
  report: { view: ReportPage },
  contracts: { view: ContractsPage },
};

export function render(page, { html = null } = {}) {
  const app = createSSRApp(App, { page });
  app.provide(VIEW, { tail: null, ...VIEWS[page.kind] });
  if (html !== null) app.provide(SPEC_HTML, html);
  return renderToString(app);
}
