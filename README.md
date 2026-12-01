# Prismata preview

The documentation website for [Prismata](https://github.com/boomerbowser/prismata),
Meridian's design system. The site consumes `@prismata/core` and publishes no
package of its own.

## What is in this repository

The site is written in Vue 3 and built to static HTML.

| Path | What it is |
|---|---|
| `src/` | The site: `App.vue` and `shell/` are the frame every page shares, `pages/` holds one component for each kind of page, `composables/` the state they share, `behaviour/` what belongs to the document and not to one component (control state, motion feedback, the shader layer), and `site.js` the site index. |
| `website/` | The static tree, copied into the build as it is: the site's stylesheets, the generated motion catalogue and engine bundle, the evidence under `verification/`, and the library the assembler places under `vendor/`. No page script is written here. |
| `tools/` | The build (`build.mjs`, `markdown.mjs`, `assemble-site.mjs`) and the checks. |
| `dist/` | The built site. Not committed. It is what `npm run serve` serves, what the checks read and what Vercel deploys. |
| `validation/` | The visual-regression baselines, which are never served. |

Prismata itself is a dependency. The tokens, the resolver, the headless core, the
stylesheets, the icons, the shaders and the eleven specification chapters are in
`@prismata/core`. A wrong token value or specification sentence has to be
corrected in the library and reaches the site with the next release.

## How a page is built

`npm run build` runs `tools/build.mjs`:

1. `tools/assemble-site.mjs` copies the installed library into
   `website/vendor/@prismata/core/`. That folder is gitignored and rebuilt on
   every build, so never commit or edit anything under it. The site addresses
   the library at a path with the same shape as the installed one.
2. Vite builds each page's browser script into `dist/build/` and copies
   `website/` into `dist/`.
3. Every page is rendered to HTML from its Vue component and written to the
   address it has always had (`docs/tokens.html`, `playground.html`). A page
   reads complete with scripting off. In the browser, Vue takes over the HTML
   it was sent; there is no client-side router, and every link is a page load.
4. The search index is written from the rendered pages.

The specification chapters are markdown in the package. `tools/markdown.mjs`
renders them, and the browser never re-renders them: a chapter is static HTML
that Vue steps over, so the catalogue's 286 tables cost the reader no script.

The library's own scripts (`prismata.js`, `motion.js`, the headless core) load
as the package ships them and are called as globals. The components hold no
token value and no material CSS: they write Prismata's classes and ask the
library for everything else.

## Running it

```
npm install
python3 -m venv .venv && .venv/bin/pip install -r tools/requirements.txt
npm run build      # assemble the library, then render every page into dist/
npm test           # the build, plus tokens, motion, documentation drift, artifacts
npm run serve      # http://127.0.0.1:4321/
```

Python is needed for `serve`, the link check in `npm test` and the frame
comparison, not for the build. `serve` refuses to start until the site has been
built.

With the site served, the browser checks are `npm run verify:hydration`,
`verify:behaviour`, `verify:motion-runtime`, `verify:scroll`, `verify:interactions`, `verify:shaders`,
`verify:forced-colours` and `verify:visual`. `verify:hydration` fails when a
browser could not take a page over exactly as the build rendered it; build with
`PRISMATA_HYDRATION_DETAILS=1` to have each mismatch named.

## The dependency

The library comes from npm, as it does for any other consumer. The site renders
only what the published package contains, and states the installed version in
every footer and on the Playground's canvas; neither is typed by hand.

`vercel.json` declares `installCommand: "npm ci"`, `buildCommand: "npm run build"`
and `outputDirectory: "dist"`. The deployment installs the library and the
build tools from the registry and builds the site.

## Checking a deployment

After a deployment, request:

```
/vendor/@prismata/core/assets/prismata.css
```

A `404` means the build did not run and every page renders unstyled.
`npm run verify:deploy` checks the built tree and catches the same fault before
release. It resolves every `href` and `src` as a file, the way a static host
does.

A preview deployment is behind Vercel Authentication. An unauthenticated request
answers `302` to `vercel.com/sso-api`, so make the check from a signed-in
browser, or with `vercel curl`.

## Visual baselines

The visual check compares rendered frames with stored baselines, and the text on
a page is part of a frame. A change to page copy changes frames, so the baselines
have to be captured again on the CI runner afterwards. See
`validation/baselines/README.md`.
