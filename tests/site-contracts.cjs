/* What the documentation website owes the library it installs.
 *
 * These two checks came from Prismata's own `tests/core-contracts.cjs` and moved
 * here with the site they are about. Both compare something this repository
 * authors against something `@prismata/core` publishes, and this is the only
 * place both are present.
 *
 *   node tests/site-contracts.cjs
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const SITE = path.join(ROOT, 'website');
/* The built site: the pages as they are served. */
const DIST = path.join(ROOT, 'dist');
const CORE = path.join(ROOT, 'node_modules/@prismata/core');

const results = [];
const check = (name, fn) => {
  try { fn(); results.push({ name, status: 'pass' }); }
  catch (error) { results.push({ name, status: 'fail', detail: error.message }); }
};

/* The layout tokens were derived from the preview's own layout, so nothing has
   drifted yet; it will, the first time a token changes and the stylesheet does
   not. Lengths are var() references now. Breakpoints cannot be:
   `@media (max-width: 1150px)` will not take a custom property. So they are
   checked instead.

   Every width in a `@media` query in site.css must either be one of Prismata's
   four shell breakpoints or be named below as a component's own threshold,
   which is not Prismata's to own. The allowlist is short and each entry says
   what it is, so adding a width is an explicit decision. */
const COMPONENT_WIDTHS = new Map([
  [1000, 'the documentation shell narrows its sidebar before the marketing shell does'],
  [860, 'the documentation shell drops its sidebar'],
  [700, 'the reference image strip goes from three across to two'],
  [450, 'the reference image strip goes to one'],
  [360, 'the playground stage on the narrowest phones: the dock drops its icons and a specimen card stacks its note'],
]);

check('every breakpoint in site.css and hub.css is a token or a named exception', () => {
  const css = ['site.css', 'hub.css']
    .map((name) => fs.readFileSync(path.join(SITE, 'assets', name), 'utf8')).join('\n');
  const tokens = JSON.parse(fs.readFileSync(path.join(CORE, 'tokens/prismata.tokens.json'), 'utf8'));
  const shell = new Set(Object.values(tokens.semantic.breakpoint)
    .map((leaf) => Number.parseInt(leaf.$value, 10)));
  assert.equal(shell.size, 4, 'expected four shell breakpoints');

  const stray = [];
  for (const query of css.match(/@media[^{]*/g) ?? []) {
    for (const [, width] of query.matchAll(/(?:max|min)-width:\s*(\d+)px/g)) {
      const value = Number(width);
      if (shell.has(value) || COMPONENT_WIDTHS.has(value)) continue;
      stray.push(`${value}px in ${query.trim()}`);
    }
  }
  assert.deepEqual(stray, [], 'breakpoints that match neither a token nor a named exception');
});

/* This site overrides the library's focus halo, so the two can disagree and
   only a person reading both stylesheets would know. The halo was halved at
   Meridian's request, 2/6/12/22 to 1/3/6/11, in `controls.css`, which is what
   the site renders; the exported theme, which is what every consumer reads,
   has to carry the same spreads. Prismata React's appearance, theme and
   material gates pass with either value, because they check that
   `--pr-focus-ring` is defined rather than what it says.

   Blur and spread only, and only the first four layers. This site composes two
   further elevation layers on top of the halo and the library ships none;
   whether it should is a material question for Meridian, recorded in D-11 and
   not frozen here. The dark-mode feather alphas diverge for the same reason and
   are likewise not compared. */
check('the halo this site renders is the halo the library exports', () => {
  const geometry = (file, what) => {
    const value = /--pr-focus-ring:\s*([^;]+);/.exec(fs.readFileSync(file, 'utf8'));
    assert.ok(value, `${what} defines no --pr-focus-ring`);
    return [...value[1].matchAll(/0\s+0\s+(\d+)px\s+(\d+)px/g)].map(([, b, s]) => `${b}/${s}`);
  };
  const exported = geometry(path.join(CORE, 'assets/prismata-theme.css'), 'the installed library');
  const rendered = geometry(path.join(SITE, 'assets/controls.css'), 'this site');

  assert.equal(exported.length, 4, 'expected four halo layers in the installed theme');
  assert.deepEqual(exported, rendered.slice(0, 4),
    'this site renders a focus halo the installed library does not export');
});

/* Every variant of a Prismata button the site writes is one the installed
 * library defines.
 *
 * A class with no rule renders as an ordinary action, so nobody notices it
 * until somebody adds a rule for it again. That is how `.pr-button.secondary`
 * survived its withdrawal on 22 September 2026: the markup went on saying
 * "secondary" to a stylesheet that had no such rule, and the buttons changed
 * colour the day 3.1.0 restored it. The list of variants is therefore read
 * from the installed stylesheet, never written here.
 *
 * A button may also carry classes of the site's own (`hub-playground`,
 * `palette-use`); those must have a rule in the site's stylesheets.
 *
 * Read from the components rather than the built pages, because the built
 * pages are output: fixing them without fixing the source puts the class back
 * on the next build.
 */
check('every class the site puts on a Prismata button has a rule', () => {
  const dir = path.join(ROOT, 'src');
  const sources = fs.readdirSync(dir, { recursive: true }).filter((name) => /\.(vue|js)$/.test(name));
  assert.ok(sources.length > 10, `no components under ${dir}; this check is looking at nothing`);

  const library = fs.readFileSync(path.join(CORE, 'assets/prismata.css'), 'utf8');
  const variants = new Set([...library.matchAll(/\.pr-button\.([a-z-]+)/g)].map(([, name]) => name));
  assert.ok(variants.has('primary'), 'the installed stylesheet defines no .pr-button.primary; this check is reading the wrong file');
  const own = fs.readdirSync(path.join(SITE, 'assets')).filter((name) => name.endsWith('.css'))
    .map((name) => fs.readFileSync(path.join(SITE, 'assets', name), 'utf8')).join('\n');

  const unruled = [];
  for (const source of sources) {
    const text = fs.readFileSync(path.join(dir, source), 'utf8');
    for (const [, classes] of text.matchAll(/class="([^"]*\bpr-button\b[^"]*)"/g)) {
      for (const name of classes.split(/\s+/).filter(Boolean)) {
        if (name === 'pr-button' || variants.has(name)) continue;
        if (name.startsWith('pr-') ? library.includes(`.${name}`) : own.includes(`.${name}`)) continue;
        unruled.push(`${source}: "${classes}" — no rule for .${name}`);
      }
    }
  }
  assert.deepEqual(unruled, [], 'classes on a Prismata button that no stylesheet defines');
});

/* Every motion the site plays is one the installed library has.
 *
 * `PrismataMotion.play` throws on a name it does not know, and it throws where
 * it is called: in the middle of a handler, after the state has changed and
 * before whatever came next. The motion studies went on playing `busy` and
 * `reaction` for two months after 2.3.0 withdrew them. The reaction threw in
 * the console; the hashing example disabled its button, threw, and never
 * enabled it again. Nothing failed, because nothing pressed the button.
 *
 * So the names are read from the components and held against the installed
 * catalogue and the runtime's own material names.
 */
check('every motion the site plays is in the installed catalogue', () => {
  const recipes = JSON.parse(fs.readFileSync(path.join(CORE, 'tokens/motion-recipes.json'), 'utf8')).recipes;
  const runtime = fs.readFileSync(path.join(CORE, 'assets/motion.js'), 'utf8');
  const materials = /durationNames\s*=\s*\{([^}]*)\}/.exec(runtime);
  assert.ok(materials, 'could not read the material motions from the installed motion.js');
  const known = new Set([
    ...recipes.map((recipe) => recipe.id),
    ...[...materials[1].matchAll(/['"]?([a-z-]+)['"]?\s*:/g)].map(([, name]) => name),
  ]);
  assert.ok(known.has('press') && known.has('frost'), 'the installed catalogue has no press or frost; this check is reading the wrong files');

  const dir = path.join(ROOT, 'src');
  const unknown = [];
  let seen = 0;
  for (const source of fs.readdirSync(dir, { recursive: true }).filter((name) => /\.(vue|js)$/.test(name))) {
    const text = fs.readFileSync(path.join(dir, source), 'utf8');
    /* The second argument of a play() call, which may choose between two
       names, and the names an overlay is given to enter and leave by. */
    const named = [
      ...[...text.matchAll(/\bplay\(\s*[^,\n{}]+,\s*([^,)\n]+)/g)].map(([, argument]) => argument),
      ...[...text.matchAll(/\b(?:enter|leave):\s*('[^']+')/g)].map(([, argument]) => argument),
    ];
    /* The contracts page plays names on purpose, refused ones included. */
    if (source.endsWith('contracts.js')) continue;
    for (const argument of named) {
      /* A name is a bare literal. One inside a call or a comparison is
         something else: getAttribute('aria-checked') === 'true'. */
      const bare = argument.replace(/[\w.]+\('[^']*'\)?/g, '').replace(/[!=]==?\s*'[^']*'/g, '');
      for (const [, name] of bare.matchAll(/'([^']+)'/g)) {
        seen += 1;
        if (!known.has(name)) unknown.push(`${source}: plays '${name}', which the installed library does not have`);
      }
    }
  }
  assert.ok(seen > 30, `found only ${seen} motion names in the components; this check has stopped reading them`);
  assert.deepEqual(unknown, [], 'motion names the installed library does not have');
});

/* A stray closing tag does not fail a build or show in a diff of prose, and a
   browser repairs it silently by closing the layout early. The catalogue lost
   its gutter, its header and its sidebar that way: every table closed one
   `<div>` more than it opened, so nine tenths of the chapter rendered outside
   the page's shell. These elements have no optional end tag, so their opening
   and closing tags must count the same on every page. */
check('every page closes the containers it opens, and no more', () => {
  const pages = [];
  (function walk(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) { if (!['vendor', 'build', 'reference', 'artifacts'].includes(entry.name)) walk(full); }
      else if (entry.name.endsWith('.html')) pages.push(full);
    }
  })(DIST);
  assert.ok(pages.length > 10, 'no pages found to check; run the build first');
  const unbalanced = [];
  for (const page of pages) {
    const html = fs.readFileSync(page, 'utf8').replace(/<!--[\s\S]*?-->/g, '').replace(/<(script|style|pre|code|textarea)\b[\s\S]*?<\/\1>/g, '');
    for (const tag of ['div', 'main', 'section', 'article', 'nav', 'aside', 'header', 'footer', 'table', 'figure', 'ul', 'ol', 'form']) {
      const opened = (html.match(new RegExp(`<${tag}(?=[\\s>])`, 'g')) || []).length;
      const closed = (html.match(new RegExp(`</${tag}>`, 'g')) || []).length;
      if (opened !== closed) unbalanced.push(`${path.relative(DIST, page)}: ${opened} <${tag}> opened, ${closed} closed`);
    }
  }
  assert.deepEqual(unbalanced, [], 'pages with unbalanced containers');
});

const failures = results.filter((r) => r.status === 'fail');
console.log(JSON.stringify({
  suite: 'what the site owes the library',
  checks: results.length,
  failures: failures.map((f) => ({ name: f.name, detail: f.detail })),
}, null, 2));
if (failures.length) process.exit(1);
