#!/usr/bin/env node
/* The shader layer's cost.
 *
 * The shader layer (src/behaviour/shaders.js) is installed on every page. It used to make a WebGL 2
 * context as it loaded, only to learn whether one exists, and a new context for
 * every attach, in which it compiled, linked and asked for the link status.
 * Asking makes the page wait for the GPU process, about 300 ms the first time
 * on an M2 Pro (30 November 2026). These checks are about where the work
 * happens rather than how long it takes, so they hold on any runner:
 *
 *   1. No page makes a WebGL context by loading.
 *   2. Any number of attaches share one context.
 *   3. Once warmed, an attach from a press makes no context and compiles,
 *      links and asks about nothing while the press is handled.
 *   4. An attached shader does paint, and detaching leaves the surface exactly
 *      as it was.
 *
 * Run: node tools/verify-shaders.mjs   (needs the preview server on 4321)
 */
import { chromium } from 'playwright';

const ORIGIN = process.env.PRISMATA_ORIGIN || 'http://localhost:4321';
const PAGES = ['index.html', 'components/actions.html', 'motion.html', 'docs/materials.html', 'docs/components.html', 'docs/motion.html'];

/* Runs in the page before any of its scripts. */
const probe = () => {
  const log = (window.__shaders = { contexts: 0, inPress: [], pressing: false });
  const getContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
    if (String(type).startsWith('webgl')) {
      log.contexts += 1;
      if (log.pressing) log.inPress.push('getContext');
    }
    return getContext.call(this, type, ...rest);
  };
  for (const name of ['compileShader', 'linkProgram', 'getShaderParameter', 'getProgramParameter']) {
    const original = WebGL2RenderingContext.prototype[name];
    WebGL2RenderingContext.prototype[name] = function (...args) {
      if (log.pressing) log.inPress.push(name);
      return original.apply(this, args);
    };
  }
};

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const failures = [];
const expect = (ok, message) => { if (!ok) failures.push(message); };

for (const path of PAGES) {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await page.addInitScript(probe);
  await page.goto(`${ORIGIN}/${path}`, { waitUntil: 'load' });
  await page.waitForTimeout(1500);
  const state = await page.evaluate(() => ({ contexts: window.__shaders.contexts, api: typeof window.PrismataShaders?.attach }));
  expect(state.api === 'function', `${path}: PrismataShaders.attach is missing`);
  expect(state.contexts === 0, `${path}: made ${state.contexts} WebGL context(s) by loading`);
  await page.context().close();
}

{
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await page.addInitScript(probe);
  await page.goto(`${ORIGIN}/docs/materials.html`, { waitUntil: 'load' });
  const result = await page.evaluate(async () => {
    const shaders = window.PrismataShaders;
    const log = window.__shaders;
    if (!document.createElement('canvas').getContext('webgl2')) return { skipped: true };
    log.contexts = 0;
    const surface = document.querySelector('.pr-resin, .pr-frost');
    surface.scrollIntoView({ block: 'center' });
    const before = { position: surface.style.position, isolation: surface.style.isolation, children: surface.childElementCount };
    const warmed = await shaders.warm();
    const ids = (await (await fetch(shaders.manifestUrl)).json()).shaders.map((s) => s.id);
    const painted = {};
    for (const id of ids) {
      /* As a press would: the call is made inside an input task. */
      log.pressing = true;
      const attached = shaders.attach(surface, id, { progress: 0.7, pressure: 1 });
      await Promise.resolve();
      setTimeout(() => { log.pressing = false; }, 0);
      const handle = await attached;
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      const canvas = surface.querySelector(':scope > canvas');
      const data = canvas?.getContext('2d')?.getImageData(0, 0, canvas.width, canvas.height).data;
      let lit = 0;
      if (data) for (let i = 3; i < data.length; i += 4) if (data[i]) lit += 1;
      painted[id] = handle ? lit : -1;
      handle?.detach();
    }
    const after = { position: surface.style.position, isolation: surface.style.isolation, children: surface.childElementCount };
    return { warmed, painted, before, after, contexts: log.contexts, inPress: [...new Set(log.inPress)], supported: shaders.supported };
  });
  if (result.skipped) console.warn('this browser has no WebGL 2, so nothing was attached');
  else {
    expect(result.warmed && result.supported, 'warm() reported that the shaders cannot play in a browser with WebGL 2');
    expect(result.contexts === 1, `warming and attaching every shader made ${result.contexts} WebGL contexts; the page shares one`);
    expect(result.inPress.length === 0, `while a press was handled, attach called ${result.inPress.join(', ')}`);
    for (const [id, lit] of Object.entries(result.painted)) expect(lit > 0, `${id}: ${lit < 0 ? 'attach returned nothing after warm()' : 'attached and painted nothing'}`);
    expect(JSON.stringify(result.before) === JSON.stringify(result.after), `detach left the surface changed: ${JSON.stringify(result.before)} became ${JSON.stringify(result.after)}`);
  }
  await page.context().close();
}

await browser.close();
if (failures.length) {
  for (const failure of failures) console.error(failure);
  process.exit(1);
}
console.log(JSON.stringify({ suite: 'the shader layer costs a page nothing until it plays', pages: PAGES.length, failures: [] }, null, 2));
