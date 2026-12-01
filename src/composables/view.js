/* Which page component an app renders. The server knows every page; a page's
   own bundle carries only its own. */
import { inject } from 'vue';

export const VIEW = Symbol('view');
export const useView = () => inject(VIEW);

/* The specification's rendered markdown. Only the server has it: the browser
   adopts what the server sent, so the catalogue's third of a megabyte is
   never shipped a second time as script. */
export const SPEC_HTML = Symbol('specification');
