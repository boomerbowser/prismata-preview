/* The pages behave: what a reader can do on each, done in a browser.
 *
 * The other browser checks hold a property of every page (it hydrates, it
 * scrolls, it survives forced colours). This one uses the site: it searches,
 * re-inks the book, uses the header's palette menu and light or dark switch,
 * plays the motion studies' components and reads a chapter with scripting
 * off. Each line is one thing a reader does and what must then be true.
 *
 * It exists because the hashing example on the motion page was broken for two
 * months and nothing failed: no check pressed its button.
 *
 * A Chromium run also writes what it did to
 * website/verification/behaviour-checks.json, which the verification report
 * lists. The report's list of browser scenarios used to be a record typed up
 * after a manual session in September 2026, and went on describing that
 * session after the site had been rebuilt twice.
 *
 *   node tools/verify-behaviour.mjs   (needs the built site on 4321)
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as engines from 'playwright';

const RECORD = resolve(dirname(fileURLToPath(import.meta.url)), '../website/verification/behaviour-checks.json');

/* Chromium unless told otherwise: PRISMATA_BROWSER=webkit or firefox. */
const engine = engines[process.env.PRISMATA_BROWSER || 'chromium'];

const O = process.env.PRISMATA_ORIGIN || 'http://localhost:4321';
const b = await engine.launch();
const failures = [];
let cases = 0;
/* A recipe takes as long as the machine lets it, and a runner without a GPU
   lets it take a while. What follows a motion is waited for, never timed. */
let page = null;
const eventually = (test, argument) => page.waitForFunction(test, argument, { timeout: 15000 }).then(() => true, () => false);
const closed = (id) => eventually((dialog) => !document.getElementById(dialog).open, id);
const results = [];
const ok = (name, passed, detail = '') => { cases += 1; results.push({ name, status: passed ? 'pass' : 'fail' }); if (!passed) failures.push(`${name}${detail ? `: ${detail}` : ''}`); };
const ctx=await b.newContext({viewport:{width:1280,height:900}}); const p=await ctx.newPage(); page=p; const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource/.test(m.text()))errs.push(m.text())});
// search
await p.goto(O+'/docs/tokens.html'); await p.waitForFunction(()=>document.body.__vue_app__);
await p.keyboard.press('Control+k'); ok('search opens', await p.evaluate(()=>document.querySelector('[data-search]').open));
ok('search lists pages', await p.locator('#hub-search-results [role=option]').count()>10);
await p.keyboard.type('motion'); await p.waitForTimeout(100); const n=await p.locator('#hub-search-results [role=option]').count(); ok('search filters', n>0&&n<=12, String(n));
ok('active option', await p.evaluate(()=>document.getElementById('hub-search-input').getAttribute('aria-activedescendant'))==='hub-search-option-0');
await p.keyboard.press('ArrowDown'); ok('arrow moves', await p.evaluate(()=>document.querySelector('#hub-search-option-1').getAttribute('aria-selected'))==='true');
await Promise.all([p.waitForNavigation(), p.keyboard.press('Enter')]); ok('enter navigates', !p.url().endsWith('tokens.html'), p.url());
await p.waitForFunction(()=>document.body.__vue_app__);
await p.locator('.a-search[data-search-open]').click(); await p.keyboard.press('Escape'); ok('escape closes, focus returns', await p.evaluate(()=>!document.querySelector('[data-search]').open && document.activeElement.hasAttribute('data-search-open')));
// rail
await p.goto(O+'/docs/materials.html'); await p.waitForFunction(()=>document.body.__vue_app__); await p.evaluate(()=>window.scrollTo(0,3000)); await p.waitForTimeout(400);
ok('rail marks a heading', await p.locator('.hub-rail-list a[aria-current=location]').count()===1);
// home
await p.goto(O+'/index.html'); await p.waitForFunction(()=>document.body.__vue_app__);
await p.locator('.a-swatch[data-palette=cobalt]').click();
ok('home re-inks', await p.evaluate(()=>JSON.parse(localStorage.getItem('prismata-design-system-v1')).palette==='cobalt' && document.querySelector('.a-swatch[data-palette=cobalt]').getAttribute('aria-checked')==='true' && document.querySelector('.a-swatch[data-palette=cobalt]').tabIndex===0 && /^Cobalt, /.test(document.querySelector('.a-card-read p').textContent)));
await p.locator('.a-swatch[data-palette=cobalt]').focus(); await p.keyboard.press('ArrowRight'); ok('rail arrows', await p.evaluate(()=>document.activeElement.dataset.palette==='graphite' && document.activeElement.getAttribute('aria-checked')==='true'));
/* Retired with the old front page (design 5): 'motion plate wears resin'. The
   depth card's held states are checked instead. */
ok('the depth card holds its states', await p.evaluate(()=>{const [a,b]=document.querySelectorAll('.a-card-actions .pr-button');return a.dataset.prismataState==='convex' && b.dataset.prismataState==='dipped';}));
// header: the palette menu and the light or dark switch, on every page
await p.goto(O+'/docs/colors.html'); await p.waitForFunction(()=>document.body.__vue_app__);
await p.locator('[aria-controls=palette-menu]').click(); ok('the palette menu opens on the current palette', await eventually(()=>getComputedStyle(document.getElementById('palette-menu')).display!=='none' && document.activeElement.getAttribute('role')==='menuitemradio' && document.activeElement.getAttribute('aria-checked')==='true'));
await p.keyboard.press('Escape'); ok('escape closes the palette menu, focus returns', await eventually(()=>getComputedStyle(document.getElementById('palette-menu')).display==='none' && document.activeElement.getAttribute('aria-controls')==='palette-menu'));
await p.locator('[aria-controls=palette-menu]').click(); await p.locator('#palette-menu [role=menuitemradio]', { hasText: 'Cobalt' }).click();
ok('the palette menu chooses, saves and closes', await eventually(()=>JSON.parse(localStorage.getItem('prismata-design-system-v1')).palette==='cobalt' && document.querySelector('[aria-controls=palette-menu]').getAttribute('aria-label')==='Palette: Cobalt' && getComputedStyle(document.getElementById('palette-menu')).display==='none'));
const wasMode=await p.evaluate(()=>document.documentElement.dataset.prismataMode);
await p.locator('.a-mode-toggle').click(); ok('the mode switch turns the page', await eventually((was)=>['light','dark'].includes(document.documentElement.dataset.prismataMode) && document.documentElement.dataset.prismataMode!==was, wasMode));
const nowMode=await p.evaluate(()=>document.documentElement.dataset.prismataMode);
await p.goto(O+'/docs/tokens.html', { waitUntil: 'domcontentloaded' }); ok('the next page opens in the chosen palette and mode', await p.evaluate((mode)=>document.documentElement.dataset.prismataMode===mode && getComputedStyle(document.documentElement).getPropertyValue('--pr-primary').trim()!=='', nowMode));
await p.waitForFunction(()=>document.body.__vue_app__); await p.locator('.a-mode-toggle').click(); ok('the mode switch hands back to the system', await eventually(()=>JSON.parse(localStorage.getItem('prismata-design-system-v1')).mode==='system'));
// motion
await p.goto(O+'/motion.html'); await p.waitForFunction(()=>document.body.__vue_app__);
/* As many as the installed library publishes (69 in 4.0). */
const RECIPES = JSON.parse(readFileSync(new URL('../node_modules/@prismata/core/tokens/motion-recipes.json', import.meta.url), 'utf8')).recipes.length;
ok('recipes rendered', await p.locator('.recipe-card').count()===RECIPES && new RegExp(`${RECIPES} of ${RECIPES}`).test(await p.locator('#recipe-count').textContent()));
await p.locator('#recipe-search').fill('tooltip'); ok('recipes filter', await p.locator('.recipe-card:not([hidden])').count()<10);
await p.locator('[data-replay=frost]').click(); ok('replay reports', await eventually(()=>/Replay Frost: (complete|shown)/.test(document.getElementById('motion-result').textContent)), await p.locator('#motion-result').textContent());
await p.locator('#suite-tab-details').click(); ok('tabs', await p.evaluate(()=>!document.getElementById('suite-panel-details').hidden && document.getElementById('suite-panel-overview').hidden));
await p.keyboard.press('ArrowRight'); ok('tab arrows', await p.evaluate(()=>document.activeElement.id==='suite-tab-usage' && !document.getElementById('suite-panel-usage').hidden));
await p.locator('#suite-menu-trigger').click(); await p.waitForTimeout(200); ok('menu opens, focus in', await p.evaluate(()=>!document.getElementById('suite-menu').hidden && document.activeElement.dataset.densityChoice==='comfortable'));
await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); ok('menu chooses and closes', await eventually(()=>document.getElementById('suite-menu').hidden && document.getElementById('suite-density-list').dataset.density==='compact' && document.activeElement.id==='suite-menu-trigger'));
await p.locator('#suite-add').click(); await p.waitForTimeout(100); ok('list adds', await p.locator('#suite-list li').count()===3);
await p.locator('#suite-list li').nth(2).locator('[data-up]').click(); await p.waitForTimeout(100); ok('list moves', (await p.locator('#suite-list li').nth(1).locator('span').textContent())==='Specimen 3');
await p.locator('#suite-list li').nth(0).locator('button').nth(1).click(); ok('list removes', await eventually(()=>document.querySelectorAll('#suite-list li').length===2));
await p.locator('#suite-name').fill('ab'); await p.locator('#suite-form button[type=submit]').click(); await p.waitForTimeout(100); ok('invalid name', await p.evaluate(()=>document.getElementById('suite-name').getAttribute('aria-invalid')==='true' && !document.getElementById('suite-name-error').hidden));
await p.locator('#suite-message-form button').click(); await p.waitForTimeout(100); ok('message added', await p.locator('#suite-conversation article').count()===1);
await p.locator('#suite-conversation article button').click(); ok('reaction keeps indicator', await p.evaluate(()=>{const b=document.querySelector('#suite-conversation article button');return b.getAttribute('aria-pressed')==='true' && !!b.querySelector('.pr-indicator') && b.textContent.includes('Appreciated');}));
await p.locator('#suite-drawer-open').click(); await p.waitForTimeout(200); ok('drawer opens', await p.evaluate(()=>document.getElementById('suite-drawer').open)); await p.keyboard.press('Escape'); ok('drawer closes', await eventually(()=>!document.getElementById('suite-drawer').open && document.activeElement.id==='suite-drawer-open'));
await p.locator('#suite-work').click(); ok('work completes and frees its button', await eventually(()=>/Computed 24 digests/.test(document.getElementById('suite-work-status').textContent) && !document.getElementById('suite-work').disabled));
await p.locator('#motion-dialog').click(); await p.waitForTimeout(200); ok('motion dialog', await p.evaluate(()=>document.getElementById('spec-dialog').open && document.getElementById('dialog-content').textContent.includes('enter together'))); await p.keyboard.press('Escape'); await closed('spec-dialog');
await p.locator('#motion-mode').selectOption('light'); ok('motion mode saves', await p.evaluate(()=>JSON.parse(localStorage.getItem('prismata-design-system-v1')).mode==='light'));
// narrow menu
const q=await (await b.newContext({viewport:{width:390,height:844}})).newPage(); await q.goto(O+'/docs/materials.html'); await q.waitForFunction(()=>document.body.__vue_app__);
await q.locator('#menu-toggle').click(); ok('menu toggles', await q.evaluate(()=>document.querySelector('.a-page').hasAttribute('data-menu-open') && getComputedStyle(document.getElementById('site-menu')).display!=='none' && document.getElementById('menu-toggle').getAttribute('aria-expanded')==='true'));
// no script
const ns=await (await b.newContext({javaScriptEnabled:false})).newPage(); await ns.goto(O+'/docs/catalogue.html'); ok('reads without script', await ns.locator('main h2').count()>5 && await ns.locator('.hub-rail-list a').count()>3);
await b.close();
for (const error of errs) failures.push(`an error reached the console: ${error}`);
/* The record is Chromium's: the other engines run the same cases as a check and
   leave the committed record alone, so it does not change with whoever ran last.
   It carries no date and no version for the same reason: the report's footer
   states the installed library. */
if (!process.env.PRISMATA_BROWSER || process.env.PRISMATA_BROWSER === 'chromium') {
  writeFileSync(RECORD, `${JSON.stringify({
    scope: 'What a reader can do on each page, done in headless Chromium against the built site; not accessibility or cross-browser certification',
    cases,
    passed: results.filter((item) => item.status === 'pass').length,
    failed: results.filter((item) => item.status === 'fail').length,
    consoleErrors: errs.length,
    results,
  }, null, 2)}\n`);
}
if (failures.length) {
  for (const failure of failures) console.error(failure);
  process.exit(1);
}
console.log(JSON.stringify({ suite: 'the pages behave', cases, failures: [] }, null, 2));
