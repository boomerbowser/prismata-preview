/* A specification page: markdown that ships in @prismata/core, rendered at
 * build time.
 *
 * The content is static, and some of it is long: the catalogue is 286 tables.
 * The server writes it into the page; the browser is told only how many nodes
 * to step over, and leaves them exactly as they arrived. Nothing in here is
 * hydrated, and the page pays no script for it.
 */
import { createStaticVNode, Fragment, h, inject } from 'vue';
import { usePage } from '../composables/page.js';
import FoundationStudies from './FoundationStudies.vue';
import { SPEC_HTML } from '../composables/view.js';

export default {
  name: 'SpecPage',
  setup() {
    const html = inject(SPEC_HTML, null);
    const { nodes, studies, data } = usePage();
    /* A static node with content is kept as it is; one with none would be
       filled by reading the whole chapter back out of the document. It sits in
       a fragment because a component is otherwise taken to be one node. */
    /* A Foundations page ends with its studies (Meridian, 20 December 2026), which are live. */
    return () => h(Fragment, [createStaticVNode(html ?? ' ', nodes), studies ? h(FoundationStudies, { topic: studies, data: data || {} }) : null]);
  },
};
