/* What the motion studies' components share: one status line, and the sheet
   one of them opens from another part of the page. */
import { reactive } from 'vue';

export const suite = reactive({
  live: 'All examples are local. Reduced motion, appearance and speed apply here too.',
  /* Set by SuiteDrawer when it mounts. */
  openDrawer: null,
});

/** Play a recipe from the library's runtime, and say so if it fails. */
export function play(element, name, options) {
  return window.PrismataMotion.play(element, name, options).catch((error) => {
    suite.live = `Animation failed: ${error.message}`;
    throw error;
  });
}
