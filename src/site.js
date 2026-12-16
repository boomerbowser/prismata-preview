/* The site index: the one description of what the site contains.
 *
 * The header's tabs, the section navigation, previous and next, the footer and
 * the search index all read this list, so a page added here is reachable from
 * all of them and a page missing here is reachable from none.
 *
 * Paths are relative to the site root. Each page is [path, label, abstract];
 * the abstract is one line, for the search results.
 */
export const SECTIONS = [
  ['foundations', 'Foundations', [
    ['docs/principles.html', 'Principles', 'What the system is for, and the decisions everything else follows from.'],
    ['docs/colors.html', 'Colour', 'Eight authored palettes, contextual colour and the contrast every pair clears.'],
    ['docs/tokens.html', 'Tokens', 'The DTCG source, its generated forms and every published value.'],
    ['docs/icons.html', 'Icons', 'About a thousand icons, one stroke, one grid.'],
    ['docs/accessibility.html', 'Accessibility', 'Focus, forced colours, reduced effects and what the checks do not cover.'],
  ]],
  ['materials', 'Materials', [
    ['docs/materials.html', 'Materials', 'Plastic, Frost and Resin, and the three specials that sit beside them.'],
  ]],
  ['components', 'Components', [
    ['docs/components.html', 'Components', 'How each component wears the materials, state by state.'],
    ['docs/catalogue.html', 'Catalogue', 'Every component Prismata specifies, by category.'],
    ['docs/motion-components.html', 'Component motion', 'The motion each component plays, and when it plays it.'],
  ]],
  ['motion', 'Motion', [
    ['docs/motion.html', 'Motion', 'Recipes, springs and the rule that nothing moves at rest.'],
    ['motion.html', 'Motion studies', 'Every recipe, playable, at your speed.'],
  ]],
  ['platforms', 'Platforms', [
    ['platforms.html', 'Platforms', 'The component libraries that implement Prismata, and where each stands.'],
    ['docs/adoption.html', 'Adoption', 'Install, build, theme, and the bar a platform library has to clear.'],
  ]],
  ['evidence', 'Evidence', [
    ['verification/report.html', 'Verification', 'What was checked, how, and what the checks do not cover.'],
  ]],
].map(([key, label, pages]) => ({
  key, label, pages: pages.map(([path, name, abstract]) => ({ path, label: name, abstract })),
}));

/* Pages that belong to no section: the front page, and the Playground, which
   the header offers as its one action. */
export const UNSECTIONED = {
  'index.html': 'Prismata', 'playground.html': 'Playground', 'motion-contracts.html': 'Motion runtime checks',
};

/* Where the library sits inside the site. tools/assemble-site.mjs copies the
   installed package there on every build. */
export const CORE = 'vendor/@prismata/core';
export const SPRITE = `${CORE}/assets/icons.svg`;
export const REPOSITORY = 'https://github.com/boomerbowser/prismata';
export const REACT_DOCS = 'https://prismata-react.vercel.app';
export const DESCRIPTION = 'Prismata, the design system for Meridian Digital products: tokens, materials, '
  + 'motion and components, with the evidence for each.';

/** How many levels up the site root is, from a page at `path`. */
export const rootOf = (path) => '../'.repeat(path.split('/').length - 1);

export function sectionOf(path) {
  return SECTIONS.find((section) => section.pages.some((page) => page.path === path)) || null;
}

/** Every sectioned page in reading order, for previous and next. */
export const flatPages = () => SECTIONS.flatMap((section) => section.pages);
