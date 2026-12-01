import { mount } from './client.js';
import PlatformsPage from './pages/PlatformsPage.vue';
import ReportPage from './pages/ReportPage.vue';
import SpecPage from './pages/SpecPage.js';

const kind = JSON.parse(document.getElementById('page-data').textContent).kind;
mount({ platforms: PlatformsPage, report: ReportPage }[kind] || SpecPage);
