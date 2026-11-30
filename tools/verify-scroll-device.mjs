#!/usr/bin/env node
/* The scroll contract, on a real phone (Prismata's D-4).
 *
 * `verify-scroll.mjs` checks every scroll container on an emulated phone and a
 * desktop. The phone leg proves behaviour (a swipe does not chain) but not
 * appearance, because Playwright's mobile emulation uses overlay scrollbars on
 * which `scrollbar-gutter` does nothing, and emulation cannot say what a
 * person's thumb meets on a device. Meridian ruled on 29 September 2026 that a
 * real Android phone closes it.
 *
 * So this runs the same contract in Chrome on a connected phone, and adds a
 * check only a device can make: whether content shifts when a scrollbar
 * appears, which `scrollbar-gutter: stable` exists to prevent. Each
 * vertical scroll container's content width is measured as it is, and again with
 * its block overflow switched off; if the scrollbar the device draws takes room,
 * the two differ unless the gutter reserved it. On an overlay-scrollbar device
 * they are equal by construction, and the measurement says so rather than
 * assuming it. A screenshot of each page is kept for looking at.
 *
 * Needs, on the phone: USB debugging on and this computer allowed; Chrome, with
 * "Enable command line on non-rooted devices" turned on in chrome://flags
 * (Playwright's Android driver requires it). On this computer: `adb` on the
 * path, and the preview served on 4321, which the phone reaches through
 * `adb reverse`, set up by this script.
 *
 *   npm run verify:scroll:device [-- --keep <dir>]
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { _android as android } from 'playwright';

const PORT = 4321;
const PAGES = [
  'index.html', 'playground.html', 'motion.html',
  'docs/materials.html', 'docs/components.html', 'docs/tokens.html', 'docs/catalogue.html',
];
const keepAt = process.argv.indexOf('--keep');
const KEEP = keepAt === -1 ? null : process.argv[keepAt + 1];
if (KEEP) mkdirSync(KEEP, { recursive: true });

const [device] = await android.devices();
if (!device) {
  console.error('No Android device is connected. Connect a phone with USB debugging on, allow this computer, and run again.');
  process.exit(2);
}
const MODEL = device.model();
execFileSync('adb', ['-s', device.serial(), 'reverse', `tcp:${PORT}`, `tcp:${PORT}`]);
console.log(`Device: ${MODEL} (${device.serial()}), reaching the preview on localhost:${PORT}.`);

await device.shell('am force-stop com.android.chrome');
const context = await device.launchBrowser();
const failures = [];
const measured = [];

for (const page of PAGES) {
  const tab = await context.newPage();
  await tab.goto(`http://localhost:${PORT}/${page}`, { waitUntil: 'load' });
  await tab.waitForTimeout(900);
  /* A vertical scroller, put there by the site's own control. On a phone every
     container the pages show at rest scrolls across (tables), so without this
     the one question this script adds would never be asked. The playground's
     "inspect the export" opens the specification dialog with the generated CSS
     as code, which scrolls down inside the dialog's body: the scroller a Prismata
     dialog has had since 2.3.0. */
  const opener = await tab.$('#inspect-export');
  if (opener) {
    await opener.scrollIntoViewIfNeeded();
    await opener.click();
    await tab.waitForTimeout(600);
  }
  await tab.evaluate(() => {
    for (const dialog of document.querySelectorAll('dialog')) if (!dialog.open) dialog.show();
  });
  await tab.waitForTimeout(200);

  const found = await tab.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll('*')) {
      if (el === document.documentElement || el === document.body) continue;
      const cs = getComputedStyle(el);
      const scrollsY = el.scrollHeight > el.clientHeight + 2;
      const scrollsX = el.scrollWidth > el.clientWidth + 2;
      if (!/(auto|scroll|overlay)/.test(cs.overflowX + cs.overflowY) || (!scrollsX && !scrollsY)) continue;
      /* Whether a scrollbar appearing moves the content: the content box as it
         is, and again with block overflow off, so no scrollbar can be drawn. */
      let shift = null;
      if (scrollsY) {
        const withBar = el.clientWidth;
        const before = el.style.overflowY;
        el.style.overflowY = 'hidden';
        const without = el.clientWidth;
        el.style.overflowY = before;
        shift = without - withBar;
      }
      out.push({
        name: (el.className || el.tagName).toString().trim().slice(0, 40),
        overscrollBehavior: cs.overscrollBehavior,
        scrollbarGutter: cs.scrollbarGutter,
        scrollbarColor: cs.scrollbarColor,
        scrollsY,
        shift,
      });
    }
    return out;
  });

  const trapped = await tab.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll('*')) {
      if (el === document.documentElement || el === document.body) continue;
      const cs = getComputedStyle(el);
      if (!/(auto|scroll|overlay)/.test(cs.overflowX + cs.overflowY)) continue;
      if (el.getClientRects().length === 0) continue;
      const name = (el.className || el.tagName).toString().trim().slice(0, 40);
      /* A surface over the page: a dialog and what is inside it. The page behind
         it must not move, so it contains both axes whether or not it overflows. */
      if (el.closest('dialog, [role="dialog"]')) {
        if (el.matches('dialog, [role="dialog"], .pr-dialog-body') && !/contain|none/.test(cs.overscrollBehaviorY)) out.push(`${name}: a dialog chains its scroll to the page behind it`);
        continue;
      }
      /* In the page's flow. `contain` is honoured on an axis with nothing to
         scroll, so there it stops the page moving under a swipe or a wheel. */
      if (el.scrollHeight <= el.clientHeight + 2 && cs.overscrollBehaviorY !== 'auto') {
        out.push(`${name}: holds vertical scrolling it has nothing to scroll with (overscroll-behavior-y: ${cs.overscrollBehaviorY}), so the page does not move under it`);
      }
      if (el.scrollWidth > el.clientWidth + 2 && el.scrollHeight <= el.clientHeight + 2 && cs.overscrollBehaviorX === 'auto') {
        out.push(`${name}: a sideways scroller that chains its inline scroll (overscroll-behavior-x: auto)`);
      }
    }
    return out;
  });
  for (const problem of trapped) failures.push(`${MODEL} · ${page} · ${problem}`);

  for (const container of found) {
    const where = `${MODEL} · ${page} · ${container.name}`;
    measured.push({ where, ...container });
    if (!/rgba?\(/.test(container.scrollbarColor)) failures.push(`${where}: uses the operating system's scrollbar (scrollbar-color: ${container.scrollbarColor})`);
    if (container.scrollsY && container.shift !== 0) failures.push(`${where}: content shifts ${container.shift}px when its scrollbar appears (scrollbar-gutter: ${container.scrollbarGutter})`);
  }
  if (KEEP) await tab.screenshot({ path: `${KEEP}/${page.replace(/\//g, '-').replace('.html', '')}.png`, fullPage: false });
  await tab.close();
}

await context.close();
await device.close();

/* Fail closed. A run that met no vertical scroller measured nothing about the
   shift it exists to measure, and a green result would say otherwise. The first
   runs on a Pixel 6 Pro met fifty-one containers, every one horizontal, and
   passed. */
const vertical = measured.filter((m) => m.scrollsY).length;
if (vertical === 0) failures.push('measured no vertical scroll container, so whether content shifts when a scrollbar appears was not asked');

console.log(JSON.stringify({
  suite: 'the scroll contract, on a phone',
  device: MODEL,
  containers: measured.length,
  vertical,
  shifting: measured.filter((m) => m.scrollsY && m.shift !== 0).length,
  measuredVertical: measured.filter((m) => m.scrollsY).map((m) => `${m.where}: ${m.shift}px (scrollbar-gutter: ${m.scrollbarGutter})`),
  failures,
}, null, 2));
if (failures.length) process.exit(1);
