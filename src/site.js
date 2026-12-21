/* The site index: the one description of what the site contains.
 *
 * The header's tabs, the section navigation, previous and next, the footer and
 * the search index all read this list, so a page added here is reachable from
 * all of them and a page missing here is reachable from none.
 *
 * Paths are relative to the site root. Each page is [path, label, abstract];
 * the abstract is one line, for the search results. A page may hold pages of
 * its own (a component category holds its components): the rail shows them
 * under it while the reader is inside it.
 */
import shell from './data/shell.json';

/* From the installed library (tools/shell-data.mjs). */
export const PALETTES = shell.palettes;
export const CATEGORIES = shell.categories;

export const SECTIONS = [
  ['foundations', 'Foundations', [
    ['foundations.html', 'Overview', 'What every Prismata screen is made of, on every platform.'],
    ['docs/principles.html', 'Principles', 'What the system is for, the decisions everything follows from, and accessibility.'],
    ['docs/materials.html', 'Materials', 'Plastic, Frost, Resin, Haze and Stone, where each may sit, and the overlays.'],
    ['docs/colors.html', 'Colour', 'Eight palettes, each in light and dark, the contrast every pair clears, and the atmosphere.'],
    ['docs/typography.html', 'Typography & Icons', 'Manrope in six steps, and Prismata\'s own icons on one construction.'],
    ['docs/elevation.html', 'Elevation', 'How far each part lifts out or sinks in, and how states bend it.'],
    ['docs/motion.html', 'Motion', 'Every press, hover and arrival, long enough to see.'],
    ['docs/spacing.html', 'Spacing', 'The room every element keeps, and the layout shell.'],
    ['docs/tokens.html', 'Tokens', 'The DTCG source, its generated forms and every published value.'],
  ]],
  ['components', 'Components', [
    ['docs/components.html', 'Overview', 'How each component wears the materials, state by state.'],
    /* One page per category, in the catalogue's order, each holding its components. */
    ...CATEGORIES.map((category) => [`components/${category.id}.html`, category.name, category.line,
      category.components.map(({ id, name }) => [`components/${id}.html`, name, null])]),
    ['docs/motion-components.html', 'Component motion', 'The motion each component plays, and when it plays it.'],
    ['docs/catalogue.html', 'Full catalogue', 'Every component Prismata specifies, on one page.'],
  ]],
  ['platforms', 'Platforms', [
    ['platforms.html', 'Platforms', 'Which library carries Prismata where.'],
    ['docs/adoption.html', 'Adoption', 'Install, build, theme, and the bar a platform library has to clear.'],
  ]],
  ['start', 'Get started', [
    ['get-started.html', 'Get started', 'Pick your platform, install it and wrap your app.'],
  ]],
].map(([key, label, pages]) => ({
  key, label, pages: pages.map(function page([path, name, abstract, children]) {
    return { path, label: name, abstract, ...(children && { children: children.map(page) }) };
  }),
}));

/* The tools and the evidence: reached from their topic pages and the footer,
   not from the header (answer 3A, 16 December 2026). */
export const TOOLS = [
  ['playground.html', 'Playground'], ['motion.html', 'Motion studies'],
];
export const EVIDENCE = [
  ['verification/report.html', 'Verification'], ['motion-contracts.html', 'Motion runtime checks'],
];

/* The libraries that carry Prismata, in the order the site shows them. The
   status comes from the installed registry (tokens/libraries.json); what each
   runs on and where its own documentation lives are the site's to say. */
export const LIBRARIES = [
  { framework: 'React', name: 'Prismata React', on: 'Web', docs: 'https://prismata-react.vercel.app' },
  { framework: 'Rust', name: 'Prismata Rust', on: 'Windows and Linux', docs: null },
  { framework: 'SwiftUI', name: 'Prismata SwiftUI', on: 'iOS, macOS, tvOS, visionOS', docs: null },
  { framework: 'Jetpack Compose', name: 'Prismata Compose', on: 'Android', docs: null },
  { framework: 'React Native', name: 'Prismata Native', on: 'React Native', docs: null },
];

/* What the site wears before the reader chooses: Graphite, following the
   system's light or dark, as the approved boards are drawn (design 5, A).
   Prism stays the library's own default. */
export const SITE_DEFAULTS = { palette: 'graphite', mode: 'system' };

/* The licence, as Meridian chose it (3A, 16 December 2026). */
export const LICENCE = 'Code is MIT. Documentation, pictures and Sketch files are CC BY 4.0: free to use, with attribution.';

/* Pages that belong to no section: the front page, the tools and the evidence. */
export const UNSECTIONED = {
  'index.html': 'Prismata', 'playground.html': 'Playground', 'motion.html': 'Motion studies',
  'verification/report.html': 'Verification', 'motion-contracts.html': 'Motion runtime checks',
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

/** Every sectioned page in reading order, a page's own pages after it, for
 *  previous and next. */
export const flatPages = () => SECTIONS.flatMap((section) => section.pages.flatMap((page) => [page, ...(page.children ?? [])]));

export function sectionOf(path) {
  const listed = SECTIONS.find((section) => section.pages.some((page) => page.path === path || page.children?.some((child) => child.path === path)));
  // every component page is in Components (the model's pages, 3B)
  return listed || (path.startsWith('components/') ? SECTIONS.find((section) => section.key === 'components') : null);
}

/** The page in the section's list that holds `path`: itself, or the page it sits under. */
export const parentOf = (path) => SECTIONS.flatMap((section) => section.pages)
  .find((page) => page.path === path || page.children?.some((child) => child.path === path)) ?? null;
