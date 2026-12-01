/* What every component may ask about the page it is on. */
import { inject, provide, reactive } from 'vue';
import { rootOf, sectionOf } from '../site.js';

const PAGE = Symbol('page');

export function providePage(page) {
  const context = {
    ...page,
    /* The prefix that turns a site path into one this page can follow. */
    root: rootOf(page.path),
    section: sectionOf(page.path),
    /* The section menu, which the narrow layout opens from the header. */
    menu: reactive({ open: false }),
    /* Search is one dialog, opened from the header or the keyboard. */
    search: reactive({ open: null }),
  };
  provide(PAGE, context);
  return context;
}

export const usePage = () => inject(PAGE);
