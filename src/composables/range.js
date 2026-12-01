/* `v-range`: keep a range input's filled track at its value.
 *
 * The fill is a custom property the stylesheet reads, and the arithmetic is
 * the library's (`PrismataCore.state.rangeProgress`). assets/controls.js sets
 * it when the reader moves a range; this sets it when the page does, which no
 * event reports: a reset, or a preference read back from storage.
 */
function sync(el) {
  const state = globalThis.PrismataCore?.state;
  if (!state) return;
  el.style.setProperty('--pr-range-progress', `${state.rangeProgress({
    value: el.value, min: el.min || 0, max: el.max || 100,
  })}%`);
}

export const vRange = { mounted: sync, updated: sync };
