/* The reader's appearance preferences, shared by every page.
 *
 * One record in this browser's storage holds them, so a palette chosen on the
 * front page is the palette the Playground opens in, and the other way round.
 * Normalising, resolving and auditing are the library's (`Prismata`, from
 * @prismata/core's prismata.js); nothing here knows a token's value.
 *
 * The server renders every page in the library's defaults, and a page first
 * hydrates in them too, so what Vue expects is what the server sent. The saved
 * record is read once the page has mounted. Before that, the document's head
 * has already applied the mode and the theme (FIRST_PAINT, below) to <html>,
 * which Vue does not render, so the first paint is the reader's own.
 */
import { reactive, readonly } from 'vue';
import { SITE_DEFAULTS } from '../site.js';

export const STORAGE_KEY = 'prismata-design-system-v1';

const store = reactive({ state: null, mode: 'light', storage: true, ready: false });
let media = null;

const library = () => globalThis.Prismata;

/* The library's resolver normalises what it resolves. The atmosphere style
   (3.1) is a preference its headless core defines and an attribute writes, so
   it is carried beside the resolver's state and checked against the core's
   own list. The first style is the default. */
const styles = () => globalThis.PrismataCore?.preferences?.ATMOSPHERE_STYLES ?? [];
function normalise(value = SITE_DEFAULTS) {
  const state = library().normalize(value);
  const style = value?.atmosphereStyle;
  if (styles().indexOf(style) > 0) state.atmosphereStyle = style;
  return state;
}

export function effectiveMode(state = store.state) {
  if (!state) return 'light';
  return state.mode === 'system' ? (media?.matches ? 'dark' : 'light') : state.mode;
}

/** Write a state's resolved tokens to the document. */
function apply() {
  const { state } = store;
  if (!state || !library()) return;
  const mode = effectiveMode();
  const root = document.documentElement;
  for (const [name, value] of Object.entries(library().resolve(state, mode))) root.style.setProperty(name, value);
  root.dataset.motion = state.reduceMotion ? 'reduce' : 'full';
  root.dataset.prismataMode = mode;
  root.dataset.effects = state.reduced ? 'opaque' : 'full';
  // core's stylesheet draws the overlay the preference names (R-20)
  root.dataset.prismataOverlay = state.overlay || 'glimmer';
  if (state.atmosphereStyle) root.dataset.prismataAtmosphere = state.atmosphereStyle;
  else delete root.dataset.prismataAtmosphere;
  root.style.colorScheme = mode;
  store.mode = mode;
}

function read() {
  let state = normalise();
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) state = normalise(JSON.parse(saved));
  } catch { store.storage = false; }
  return state;
}

/** Read the saved record and apply it. Call from `onMounted`; safe to call
 *  from several components, the first call does the work. */
export function startPreferences() {
  if (store.ready || !library()) return store;
  media = matchMedia('(prefers-color-scheme: dark)');
  store.state = read();
  store.ready = true;
  apply();
  /* Refresh the first-paint theme from the record, so a reader who saved
     before it existed gets one, and a new library's tokens replace old ones. */
  try { if (localStorage.getItem(STORAGE_KEY)) savePaint(); } catch { /* no storage, no cache */ }
  media.addEventListener('change', () => { if (store.state.mode === 'system') apply(); });
  /* Another tab changed the record: follow it. */
  addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return;
    store.state = read();
    apply();
  });
  return store;
}

/** Change some preferences, apply them and save the record. */
export function setPreferences(delta) {
  if (!library()) return;
  store.state = normalise({ ...(store.state || {}), ...delta });
  apply();
  savePreferences();
}

export function resetPreferences() {
  if (!library()) return;
  store.state = normalise();
  apply();
  savePreferences();
}

/* The theme the next page paints before it runs a script of its own: this
   state resolved in both modes, kept beside the record. The document's head
   (FIRST_PAINT) reads it, so a reader in dark mode, or with a palette of their
   own, never sees the site's defaults first. Written a moment after the last
   change, so a slider dragged across its range writes it once. */
export const PAINT_KEY = `${STORAGE_KEY}:paint`;
let paintTimer = 0;
function savePaint() {
  clearTimeout(paintTimer);
  paintTimer = setTimeout(() => {
    const { state } = store;
    try {
      localStorage.setItem(PAINT_KEY, JSON.stringify({ light: library().resolve(state, 'light'), dark: library().resolve(state, 'dark') }));
    } catch { /* the record still holds the choice; the next page shows it once it runs */ }
  }, 250);
}

export function savePreferences() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store.state));
    store.storage = true;
  } catch { store.storage = false; }
  savePaint();
}

/** Apply again without a change of state: the system's appearance or motion
 *  setting moved. */
export const reapplyPreferences = apply;

export const preferences = readonly(store);

/* Run inline at the top of every page's head, before the first paint: the
   saved mode, or the system's when the reader has not chosen one, and the
   saved theme for that mode. Plain ES5 in a string, as the build inlines it. */
export const FIRST_PAINT = `(function(){try{var r=document.documentElement,`
  + `s=JSON.parse(localStorage.getItem(${JSON.stringify(STORAGE_KEY)})||'null')||{},`
  + `m=s.mode==='light'||s.mode==='dark'?s.mode:(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'),`
  + `p=JSON.parse(localStorage.getItem(${JSON.stringify(PAINT_KEY)})||'null');`
  + `r.setAttribute('data-prismata-mode',m);r.style.colorScheme=m;`
  + `if(p&&p[m])for(var k in p[m])r.style.setProperty(k,p[m][k]);`
  + `if(s.reduceMotion)r.setAttribute('data-motion','reduce');if(s.reduced)r.setAttribute('data-effects','opaque');`
  + `if(s.overlay)r.setAttribute('data-prismata-overlay',s.overlay);if(s.atmosphereStyle)r.setAttribute('data-prismata-atmosphere',s.atmosphereStyle)`
  + `}catch(e){}})()`;
