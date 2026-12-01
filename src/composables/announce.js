/* One polite live region for a page, and the one dialog its specimens share.
   Both sit after the shell, outside the page's main content, so the page that
   speaks and the element that says it are different components. */
import { reactive } from 'vue';

export const stage = reactive({
  announcement: '',
  /* Set by SpecDialog when it mounts. */
  show: null,
});

export const announce = (text) => { stage.announcement = text; };
