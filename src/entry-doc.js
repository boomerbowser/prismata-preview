import { mount } from './client.js';
import ComponentPage from './pages/ComponentPage.vue';
import FoundationsPage from './pages/FoundationsPage.vue';
import GetStartedPage from './pages/GetStartedPage.vue';
import PlatformsPage from './pages/PlatformsPage.vue';
import ReportPage from './pages/ReportPage.vue';
import SpecPage from './pages/SpecPage.js';

const kind = JSON.parse(document.getElementById('page-data').textContent).kind;
mount({
  platforms: PlatformsPage, report: ReportPage, foundations: FoundationsPage,
  start: GetStartedPage, component: ComponentPage,
}[kind] || SpecPage);
