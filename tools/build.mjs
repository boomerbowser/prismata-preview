/* Build the website: render every page from its Vue component.
 *
 *   node tools/build.mjs
 *
 * 1. Assemble the installed library into website/vendor/@prismata/core/.
 * 2. Build each page's browser script, and copy website/ to dist/.
 * 3. Build the server entry and run it: every page is rendered to HTML here,
 *    so a page reads complete with scripting off, and a browser takes over
 *    what it was sent rather than drawing it again.
 * 4. Write the search index from the pages just rendered.
 *
 * dist/ is the site: what tools/serve.py serves, what the gates read and what
 * Vercel deploys. Nothing in it is committed.
 *
 * The specification markdown ships inside @prismata/core, as do the tokens,
 * the catalogue and the library registry; this repository renders what it
 * installed. A value that looks wrong here is wrong in the library and cannot
 * be corrected from this side.
 */
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseFragment } from 'parse5';
import { build } from 'vite';
import { renderSpecification } from './markdown.mjs';
import { GLYPHS } from '../src/model/web-map.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const at = (...parts) => resolve(ROOT, ...parts);
const json = (...parts) => JSON.parse(readFileSync(at(...parts), 'utf8'));
const DIST = at('dist');

execFileSync(process.execPath, [at('tools/assemble-site.mjs')], { cwd: ROOT, stdio: 'inherit' });
execFileSync(process.execPath, [at('tools/shell-data.mjs')], { cwd: ROOT, stdio: 'inherit' });

await build({ root: ROOT, logLevel: 'warn' });
await build({ root: ROOT, logLevel: 'warn', build: { ssr: true } });
const site = await import(pathToFileURL(at('.ssr/entry-server.mjs')).href);
const { CORE, SECTIONS, UNSECTIONED, DESCRIPTION, SITE_DEFAULTS, LIBRARIES, FIRST_PAINT, rootOf, sectionOf } = site;

/* The site's resting theme, exported by the installed library. */
{
  const { runInNewContext } = await import('node:vm');
  const context = { window: {} };
  for (const name of ['tokens.js', 'prismata.js']) {
    runInNewContext(readFileSync(at('node_modules/@prismata/core/assets', name), 'utf8'), context);
  }
  mkdirSync(at('dist/assets'), { recursive: true });
  writeFileSync(at('dist/assets/site-theme.css'),
    `/* Written by tools/build.mjs: @prismata/core's exportCSS(${JSON.stringify(SITE_DEFAULTS)}). */\n${context.window.Prismata.exportCSS(SITE_DEFAULTS)}\n`);
}
const manifest = json('dist/build/manifest.json');

/* The version of Prismata this site was built against: the installed
   package's. Every footer states it, and so does the Playground, so the site
   never names a version it does not show. */
const VERSION = json('node_modules/@prismata/core/package.json').version;
const tokens = json('node_modules/@prismata/core/tokens/prismata.json');
const registry = json('node_modules/@prismata/core/tokens/libraries.json').libraries;
const published = json('src/data/library-versions.json').packages;
/* The headless core, for the choices it defines: the Playground offers what
   the installed library offers, in the library's order. */
const core = createRequire(import.meta.url);
const { ATMOSPHERE_STYLES } = core('@prismata/core/core/preferences');
const { TIERS } = core('@prismata/core/core/fidelity');

/* ---- What each page loads ------------------------------------------------ */

/* Loaded by every page. Order matters: tokens define the theme the rest reads. */
/* site-theme.css is written below: the theme the site wears before the
   reader chooses (SITE_DEFAULTS), exported by the library's own resolver. */
const BASE_STYLES = [`${CORE}/assets/prismata-theme.css`, 'assets/site-theme.css', `${CORE}/assets/prismata.css`, 'assets/site.css', 'assets/hub.css'];
/* `modality.js` starts by itself and sets `data-prismata-modality` on the
   document, which Prismata's focus rings read: a ring for the keyboard, none
   for a click. A page without it draws a ring on every click. */
const BASE_SCRIPTS = [`${CORE}/assets/core/modality.js`, `${CORE}/assets/tokens.js`, `${CORE}/assets/prismata.js`,
  `${CORE}/assets/core/state.js`, `${CORE}/assets/core/preferences.js`, `${CORE}/assets/core/spring.js`,
  'assets/search-index.js'];
/* The motion runtime, for the pages that play recipes. The shared preset
   module must load before motion.js, which reads it. */
const MOTION = ['assets/vendor/prismata-engines.js?v=modal-cleanup-1', 'assets/motion-catalog.js',
  `${CORE}/assets/core/presets.js`, `${CORE}/assets/motion.js`];
/* Cache-busted by hand when the pill focus recipe changes. */
const CONTROLS = 'v=field-rim-2';
const MOTION_STYLES = [`${CORE}/assets/motion.css`];

const escape = (text) => String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function document({ page, body, title, entry, styles = [], scripts = [], headExtra = '' }) {
  const root = rootOf(page.path);
  const link = (href) => `<link rel="stylesheet" href="${root}${href}">`;
  const script = (src) => `<script src="${root}${src}" defer></script>`;
  const chunk = manifest[entry];
  if (!chunk) throw new Error(`No built script for ${entry}; is it listed in vite.config.mjs?`);
  /* The page's data, for the browser to render the same page the server did. */
  const data = JSON.stringify(page).replace(/</g, '\\u003c');
  /* The reader's mode and theme, applied before anything paints (preferences.js). */
  return '<!doctype html><html lang="en"><head><meta charset="utf-8">'
    + `<script>${FIRST_PAINT}</script>`
    + '<meta name="viewport" content="width=device-width,initial-scale=1">'
    + '<meta name="color-scheme" content="light dark">'
    + `<meta name="description" content="${escape(DESCRIPTION)}">`
    + `<title>${escape(title === 'Prismata' ? title : `${title}, Prismata`)}</title>`
    + `<link rel="icon" href="${root}${CORE}/assets/icon.svg" type="image/svg+xml">`
    + [...BASE_STYLES, ...styles].map(link).join('')
    + `<link rel="stylesheet" href="${root}assets/controls.css?${CONTROLS}">`
    + `<script type="application/json" id="page-data">${data}</script>`
    + [...BASE_SCRIPTS, ...scripts].map(script).join('')
    + `<script type="module" src="${root}${chunk.file}"></script>`
    + headExtra
    + '</head>'
    + `<body class="hub-body" data-root="${root || './'}" data-layout="${page.layout}">${body}</body></html>`;
}

const built = [];
async function write(spec, options = {}) {
  const body = await site.render(spec.page, options);
  const file = resolve(DIST, spec.page.path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, document({ ...spec, body }));
  built.push({ path: spec.page.path, title: spec.title, body, html: options.html });
}

/* ---- 1. The specification pages ------------------------------------------ */

const SPEC = at('node_modules/@prismata/core/docs');
const HEADING = /<h2 id="([^"]+)">(.*?)<\/h2>/gs;
const unescape = (text) => text.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const plain = (markup) => unescape(markup.replace(/<[^>]+>/g, '')).trim();

/* Each chapter's second-level headings, so a page elsewhere can link to a
   section by its title and the link fails the build if the title moves. */
const chapterHeadings = {};
const chapters = Object.fromEntries(readdirSync(SPEC).filter((file) => file.endsWith('.md')).sort()
  .map((name) => [name.slice(0, -3), { name, ...renderSpecification(readFileSync(resolve(SPEC, name), 'utf8'), CORE) }]));

/* A chapter as its opening (the h1 and what precedes its first section) and its sections. */
function split(html) {
  const at = [...html.matchAll(/<h2 id="([^"]+)">(.*?)<\/h2>/gs)].map((m) => ({ index: m.index, text: plain(m[2]) }));
  const opening = html.slice(0, at.length ? at[0].index : html.length);
  const sections = at.map((h, i) => ({ text: h.text, html: html.slice(h.index, i + 1 < at.length ? at[i + 1].index : html.length) }));
  return { opening, sections };
}
/* A chapter folded into another page: its title becomes a section, its sections step down. */
const fold = (html) => html.replace(/<(\/?)h([1-5])\b/g, (_, close, n) => `<${close}h${+n + 1}`);

/* The Foundations pages (Meridian, 20 December 2026): Atmosphere is part of Colour, Overlays of
   Materials and Accessibility of Principles; Typography and Icons are one page; Elevation and
   Spacing have their own. Each page ends with Studies, the site's live examples (FoundationStudies). */
const MOVED = ['The type scale', 'Elevation hierarchy', 'Spacing and the layout shell'];
const FOUNDATIONS = [
  { path: 'docs/principles.html', studies: 'principles', parts: [['principles'], ['accessibility', 'fold']] },
  { path: 'docs/materials.html', studies: 'materials', parts: [['materials', { drop: MOVED }]] },
  { path: 'docs/colors.html', studies: 'colour', parts: [['colors']] },
  { path: 'docs/typography.html', studies: 'typography', title: 'Typography & Icons', parts: [['materials', { only: ['The type scale'] }], ['icons', 'fold']] },
  { path: 'docs/elevation.html', studies: 'elevation', title: 'Elevation', parts: [['materials', { only: ['Elevation hierarchy'] }]] },
  { path: 'docs/spacing.html', studies: 'spacing', title: 'Spacing', parts: [['materials', { only: ['Spacing and the layout shell'] }]] },
  { path: 'docs/motion.html', studies: 'motion', parts: [['motion']] },
];
const FOLDED = new Set(['accessibility', 'icons']); // they live inside Principles and Typography & Icons now
const escapeText = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
function compose({ title, parts }) {
  const sources = [], pieces = [];
  let name = title;
  parts.forEach(([stem, how], i) => {
    const chapter = chapters[stem]; sources.push(chapter.name);
    const { opening, sections } = split(chapter.html);
    if (how === 'fold') { pieces.push(fold(chapter.html)); return; }
    const keep = sections.filter((s) => (!how || !how.drop || !how.drop.includes(s.text)) && (!how || !how.only || how.only.includes(s.text)));
    if (i === 0) {
      name = name || chapter.title;
      pieces.push(title && how && how.only ? `<h1 id="top">${escapeText(title)}</h1>` : opening);
    }
    pieces.push(...keep.map((s) => s.html));
  });
  return { title: name, html: pieces.join(''), sources };
}

/* What a page's studies draw from the installed tokens (src/pages/FoundationStudies.vue). */
function studiesData(topic) {
  if (topic === 'colour') return { palettes: Object.entries(tokens.palettes).map(([key, p]) => ({ key, name: p.name || key.charAt(0).toUpperCase() + key.slice(1),
    light: ['primary', 'companion', 'decorative'].map((r) => p.modes.light[r]), dark: ['primary', 'companion', 'decorative'].map((r) => p.modes.dark[r]) })) };
  if (topic === 'typography') return { type: Object.entries(tokens.typography.scale).map(([role, spec]) => ({ role, size: Math.round(tokens.typography.readingSize * spec.ratio), leading: spec.leading })) };
  return {};
}

const specPages = [
  ...Object.entries(chapters).filter(([stem]) => !FOLDED.has(stem) && !FOUNDATIONS.some((f) => f.parts[0][0] === stem && f.path === `docs/${stem}.html`) && !(stem === 'materials'))
    .map(([stem, c]) => ({ path: `docs/${stem}.html`, title: c.title, html: c.html, sources: [c.name] })),
  ...FOUNDATIONS.map((f) => ({ path: f.path, studies: f.studies, ...compose(f) })),
];
/* Links into a chapter that now lives inside another page follow it there (the ids travel with it). */
const MOVED_TO = { 'accessibility.html': 'principles.html', 'icons.html': 'typography.html' };
for (const p of specPages) p.html = p.html.replace(/href="((?:\.\.\/docs\/|docs\/)?)(accessibility|icons)\.html/g, (_, dir, stem) => `href="${dir}${MOVED_TO[`${stem}.html`]}`);
for (const p of specPages) chapterHeadings[p.path] = [...p.html.matchAll(HEADING)].map(([, id, text]) => ({ id, text: plain(text) }));
for (const p of specPages) {
  const headings = [...p.html.matchAll(HEADING)].map(([, id, text]) => ({ id, text: plain(text) }));
  if (p.studies) headings.push({ id: 'studies', text: 'Studies' });
  await write({
    title: p.title,
    entry: 'src/entry-doc.js',
    styles: MOTION_STYLES,
    page: {
      path: p.path, kind: 'spec', layout: 'doc', skip: 'Skip to specification', version: VERSION,
      footerLink: [`${CORE}/docs/${p.sources[0]}`, 'Specification source'],
      headings, studies: p.studies || null,
      data: p.studies ? studiesData(p.studies) : undefined,
      /* How many nodes the browser steps over without reading them. */
      nodes: parseFragment(p.html).childNodes.length,
    },
  }, { html: p.html });
}

/* ---- 2. The front page ---------------------------------------------------- */

const evidence = (name) => json('website/verification', name);
const count = (value) => value.toLocaleString('en-US');
const failures = (record) => (Array.isArray(record.failures) ? record.failures.length : record.failures);

function homeData() {
  const catalogue = json('node_modules/@prismata/core/tokens/catalogue.json');
  const checks = evidence('token-checks.json');
  const frames = evidence('frames.json').frames;
  const artifact = evidence('artifact-checks.json');
  const drift = evidence('doc-drift-checks.json');
  const motion = evidence('motion-runtime-checks.json');
  return {
    components: catalogue.categories.reduce((total, category) => total + category.components.length, 0),
    defaultPalette: tokens.default.palette,
    palettes: Object.entries(tokens.palettes).map(([key, p]) => ({
      key, name: p.name, description: p.description, seed: p.seed, companion: p.companion, glow: p.glow,
      light: { primary: p.modes.light.primary, canvas: p.modes.light.canvas },
      dark: { primary: p.modes.dark.primary, canvas: p.modes.dark.canvas },
    })),
    type: Object.entries(tokens.typography.scale).map(([role, spec]) => ({
      role, size: Math.round(tokens.typography.readingSize * spec.ratio), leading: spec.leading,
    })),
    materials: ['plastic', 'frost', 'resin', 'haze', 'stone', 'mirage'].map((key) => ({
      name: tokens.materials[key].name, role: tokens.materials[key].role,
      code: tokens.materials[key].primitive.split(' ')[0],
    })),
    platforms: registry.map((lib) => {
      const isBuilt = lib.status === 'built';
      return {
        framework: lib.framework, built: isBuilt,
        state: isBuilt ? (lib.stage ? `Built, ${lib.stage}` : 'Built') : 'Planned',
        package: lib.package || null, version: (lib.package && published[lib.package]) || null,
      };
    }),
    evidence: [
      [count(checks.checks), 'token pairs and composites checked',
        `${failures(checks)} failures; lowest ratio ${checks.minimum.toFixed(2)}:1`],
      [String(frames.length), 'visual regression frames',
        'light, dark, forced colours, reduced transparency, right to left, 390px'],
      [String(motion.recipes), 'motion recipes under browser contracts',
        `${motion.passed} contracts passed in a real browser`],
      [count(artifact.iconsChecked), 'icons checked against the manifest',
        `${count(artifact.localLinksAndAssets)} local links and assets resolved`],
      [String(drift.checks), 'documentation drift checks', `${failures(drift)} failures`],
    ],
  };
}

await write({
  title: 'Prismata',
  entry: 'src/entry-home.js',
  styles: MOTION_STYLES,
  /* The motion plate plays real recipes, so the page loads the motion runtime. */
  scripts: MOTION,
  /* Fragments never reach the server, so an inbound link to the old
     index.html#playground anchor can only be forwarded in the page. */
  headExtra: '<script>if(location.hash&&/^#(playground|workbench|palettes|foundations|content-blending|supporting-materials|components|media-and-text|accessibility|adoption|specification)$/.test(location.hash))'
    + 'location.replace("playground.html"+location.hash);</script>',
  page: {
    path: 'index.html', kind: 'home', layout: 'home', skip: 'Skip to content', version: VERSION,
    footerLink: ['verification/report.html', 'Verification report'], data: homeData(),
  },
});

/* ---- 3. Platforms, Foundations, Get started, the component pages ---------- */

/* The libraries, in the site's order, each with the installed registry's
   status. A library the registry does not list fails the build. */
const libraries = LIBRARIES.map((lib) => {
  const entry = registry.find((item) => item.framework === lib.framework);
  if (!entry) throw new Error(`${lib.framework} is not in @prismata/core's tokens/libraries.json`);
  const status = entry.status === 'built' ? (entry.stage ? entry.stage[0].toUpperCase() + entry.stage.slice(1) : 'Built')
    : entry.status === 'in-development' ? 'In development' : 'Planned';
  return { ...lib, status, short: lib.name.replace('Prismata ', '') };
});
/* A link to a chapter's section by its heading; a heading that has moved
   fails the build. */
function section(path, heading) {
  const found = (chapterHeadings[path] || []).find((item) => item.text === heading);
  if (!found) throw new Error(`No section "${heading}" in ${path}`);
  return `${path}#${found.id}`;
}

await write({
  title: 'Platforms',
  entry: 'src/entry-doc.js',
  page: {
    path: 'platforms.html', kind: 'platforms', layout: 'page', skip: 'Skip to the platforms', version: VERSION,
    footerLink: [`${CORE}/tokens/libraries.json`, 'Library registry'], data: { libraries },
  },
});

await write({
  title: 'Foundations',
  entry: 'src/entry-doc.js',
  page: {
    path: 'foundations.html', kind: 'foundations', layout: 'page', skip: 'Skip to the foundations', version: VERSION,
    data: {
      palettes: Object.entries(tokens.palettes).map(([key, p]) => ({ key, light: { primary: p.modes.light.primary }, dark: { primary: p.modes.dark.primary } })),
      topics: [
        ['principles', 'Principles', 'What the system is for, and the rules everything follows.', 'docs/principles.html'],
        ['materials', 'Materials', 'Plastic, Frost, Resin, Haze and Stone, and the overlays.', 'docs/materials.html'],
        ['colour', 'Colour', 'Eight palettes in light and dark, and the atmosphere.', 'docs/colors.html'],
        ['typography', 'Typography & Icons', 'Manrope in six steps, and one grid for every icon.', 'docs/typography.html'],
        ['elevation', 'Elevation', 'How far each part lifts out or sinks in.', 'docs/elevation.html'],
        ['motion', 'Motion', 'Every press, hover and arrival, long enough to see.', 'docs/motion.html'],
        ['spacing', 'Spacing', 'The room every element keeps.', 'docs/spacing.html'],
        ['tokens', 'Tokens', 'Every value, in one source and every platform\'s form.', 'docs/tokens.html'],
      ].map(([key, name, line, href]) => ({ key, name, line, href })),
    },
  },
});

await write({
  title: 'Get started',
  entry: 'src/entry-doc.js',
  page: {
    path: 'get-started.html', kind: 'start', layout: 'page', skip: 'Skip to the steps', version: VERSION,
    data: { libraries },
  },
});

/* The component pages: one for every component core's component model covers (3B; 5A,
   Meridian, 16 December 2026), its specimens rendered from the model in every state. The
   approved board drew Button; the other pages are that board with their own component. */
{
  const catalogue = json('node_modules/@prismata/core/tokens/catalogue.json');
  const byId = Object.fromEntries(catalogue.categories.flatMap((category) => category.components).map((c) => [c.id, c]));
  const MODEL = 'node_modules/@prismata/core/tokens/components';
  const index = json(MODEL, 'index.json');
  const patterns = json(MODEL, 'patterns.json').patterns;
  /* core's icons the specimens draw (src/model/web-map.mjs, GLYPHS), inlined so they take the ink */
  const icons = Object.fromEntries(Object.values(GLYPHS).filter((g) => g.file).map((g) => g.file).map((n) => [n, readFileSync(at('node_modules/@prismata/core/assets/icons', `${n}.svg`), 'utf8').replace('<svg ', '<svg aria-hidden="true" focusable="false" ')]));
  const LINES = { button: 'Starts an action. It rests raised, swells when you hover and dips when you press.' };
  const models = Object.fromEntries(index.categories.flatMap((category) => json(MODEL, category.file).components).map((m) => [m.id, m]));
  /* A category's page: every component in it at rest, in the catalogue's order. */
  for (const category of catalogue.categories) {
    if (models[category.id]) throw new Error(`The category ${category.id} and a component share the path components/${category.id}.html`);
    await write({
      title: category.name,
      entry: 'src/entry-doc.js',
      page: {
        path: `components/${category.id}.html`, kind: 'category', layout: 'doc', skip: `Skip to ${category.name}`, version: VERSION,
        footerLink: ['docs/catalogue.html', 'The catalogue'],
        data: {
          category: { id: category.id, name: category.name, description: category.description },
          components: category.components.map((c) => {
            const model = models[c.id];
            if (!model) throw new Error(`${c.id} has no component model`);
            return { id: c.id, name: c.name, summary: LINES[c.id] || c.summary || c.anatomy, model, state: Object.keys(model.states)[0] };
          }),
          patterns, icons, base: '../',
        },
      },
    });
  }
  for (const category of index.categories) {
    for (const model of json(MODEL, category.file).components) {
      const component = byId[model.id];
      if (!component) throw new Error(`${model.id} is not in the installed catalogue`);
      await write({
        title: component.name,
        entry: 'src/entry-doc.js',
        page: {
          path: `components/${model.id}.html`, kind: 'component', layout: 'doc', skip: `Skip to ${component.name}`, version: VERSION,
          footerLink: ['docs/catalogue.html', 'The catalogue'],
          data: { component, line: LINES[model.id] || component.summary || component.anatomy, libraries, model, patterns, icons, base: '../' },
        },
      });
    }
  }
}

/* ---- 3b. The verification report --------------------------------------- */

/* Rendered from the records the checks wrote, which are committed: a check
   runs against a built site, so its record is always one build behind the
   page that reports it. */
{
  const checks = evidence('token-checks.json');
  const artifact = evidence('artifact-checks.json');
  const motion = evidence('motion-runtime-checks.json');
  const text = checks.results.filter((result) => result.minimum === 4.5).map((result) => result.ratio);
  await write({
    title: 'Verification',
    entry: 'src/entry-doc.js',
    page: {
      path: 'verification/report.html', kind: 'report', layout: 'doc', skip: 'Skip to the verification summary',
      version: VERSION, footerLink: ['docs/adoption.html', 'Build and adoption guide'],
      data: {
        tokens: {
          checks: checks.checks, failures: checks.failures.length, minimum: Math.min(...text).toFixed(2),
          date: new Date(checks.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }),
        },
        artifact: { pages: artifact.htmlPages, links: artifact.localLinksAndAssets, errors: artifact.errors.length, sources: artifact.preservedSourceCopies },
        motion: { passed: motion.passed, failed: motion.failed, recipes: motion.recipes },
        behaviour: (({ cases, passed, failed, results }) => ({ cases, passed, failed, names: results.map((item) => item.name) }))(evidence('behaviour-checks.json')),
        frames: evidence('frames.json').frames.map(({ id, why }) => ({ id, why })),
        previews: evidence('previews.json').frames.map(({ id, shows }) => ({ id, shows })),
        /* The newest capture of the frame set. The folders are dated, so the
           last name is the latest. */
        capture: readdirSync(resolve(ROOT, 'website/verification/captures'), { withFileTypes: true })
          .filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort().at(-1),
      },
    },
  });
}

/* ---- 4. The interactive pages ---------------------------------------------- */

const palettes = Object.entries(tokens.palettes).map(([key, p]) => ({ key, name: p.name, seed: p.seed, companion: p.companion }));

await write({
  title: 'Playground',
  entry: 'src/entry-playground.js',
  /* The fidelity stylesheet applies to nothing until a scope asks for a tier. */
  styles: [...MOTION_STYLES, `${CORE}/assets/prismata-fidelity.css`],
  scripts: [...MOTION, `${CORE}/assets/core/palette.js`, `${CORE}/assets/core/fidelity.js`],
  page: {
    path: 'playground.html', kind: 'playground', layout: 'wide', skip: 'Skip to content', version: VERSION,
    footerLink: ['verification/report.html', 'Verification report'],
    data: {
      defaults: tokens.default, palettes, atmosphereStyles: ATMOSPHERE_STYLES, fidelityTiers: TIERS,
      /* Counted from the installed catalogue; the page said 59 after there were 60. */
      recipes: json('node_modules/@prismata/core/tokens/motion-recipes.json').recipes.length,
      /* The reading rhythm is the installed library's, not a literal in the page. */
      rhythm: `${tokens.typography.readingSize} / ${tokens.typography.readingLeading}`,
    },
  },
});

/* The motion studies are the suite: their own layout on top of the shared one. */
await write({
  title: 'Motion studies',
  entry: 'src/entry-motion.js',
  styles: [...MOTION_STYLES, 'assets/motion-suite.css'],
  scripts: MOTION,
  page: {
    path: 'motion.html', kind: 'motion', layout: 'wide', skip: 'Skip to content', version: VERSION,
    footerLink: ['verification/report.html', 'Verification report'],
    data: { defaults: tokens.default, palettes },
  },
});

/* The motion runtime's contracts, run in the reader's own browser. */
await write({
  title: 'Motion runtime checks',
  entry: 'src/entry-contracts.js',
  styles: MOTION_STYLES,
  scripts: MOTION,
  page: {
    path: 'motion-contracts.html', kind: 'contracts', layout: 'doc', skip: 'Skip to the checks', version: VERSION,
    footerLink: ['verification/motion-runtime-checks.json', 'Recorded results'],
  },
});

/* ---- 5. The search index --------------------------------------------------- */

/* Every page and each of its second-level headings, read back from the pages
   just rendered, so search finds exactly what the site has. */
const labels = { ...UNSECTIONED };
for (const section of SECTIONS) for (const page of section.pages) for (const each of [page, ...(page.children ?? [])]) labels[each.path] = each.label;
const entries = [];
for (const { path, body, html } of built) {
  const label = labels[path] || path;
  entries.push({ t: label, p: path, s: sectionOf(path)?.label || 'Start', k: 'page' });
  const main = html ?? body.split('<main', 2)[1].split('</main>', 1)[0];
  for (const [, id, text] of main.matchAll(/<h2 id="([^"]+)"[^>]*>(.*?)<\/h2>/gs)) {
    if (plain(text)) entries.push({ t: plain(text), p: `${path}#${id}`, s: label, k: 'section' });
  }
}
writeFileSync(resolve(DIST, 'assets/search-index.js'),
  `/* Written by tools/build.mjs from the rendered pages. */\nwindow.PRISMATA_SEARCH=${JSON.stringify(entries)};\n`);

rmSync(at('.ssr'), { recursive: true, force: true });
console.log(`Rendered ${built.length} pages from Vue components, against @prismata/core ${VERSION}.`);
