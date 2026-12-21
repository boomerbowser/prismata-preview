/* The reader's appearance preferences, shared by every page.
 *
 * One record in this browser's storage holds them, so a palette chosen on the
 * front page is the palette the Playground opens in, and the other way round.
 * Normalising, resolving and auditing are the library's (`Prismata`, from
 * @prismata/core's prismata.js); nothing here knows a token's value.
 *
 * The server renders every page in the library's defaults, and a page first
 * hydrates in them too, so what Vue expects is what the server sent. The saved
 * record is read once the page has mounted.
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

export function savePreferences() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store.state));
    store.storage = true;
  } catch { store.storage = false; }
}

/** Apply again without a change of state: the system's appearance or motion
 *  setting moved. */
export const reapplyPreferences = apply;

export const preferences = readonly(store);
