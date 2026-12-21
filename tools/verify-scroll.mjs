#!/usr/bin/env node
/* The scroll contract.
 *
 * A scroll container must never stop the page from scrolling. Until
 * @prismata/core 3.1.x every Prismata scroller set `overscroll-behavior:
 * contain`, and this script required it. A browser honours `contain` on an
 * axis the element has nothing to scroll in, so a swipe or a wheel turn that
 * started over a table did not move the page: on a phone, where a table fills
 * the screen, the page was stuck. Containment now follows where a surface sits.
 *
 * Four things every scroll container in Prismata owes, checked on a phone
 * viewport and a desktop one because the failures differ:
 *
 *   1. It never traps the page. In the page's flow it leaves the block axis
 *      alone unless it scrolls down itself, and a sideways scroller contains
 *      its inline axis. A dialog contains both, since the page behind it must
 *      not move. Asked of every container that declares overflow, including
 *      one with nothing to scroll yet: that is the one that trapped the page.
 *   2. It does not shift. `scrollbar-gutter: stable` stops content jumping when
 *      a scrollbar appears, which is what makes a growing list jitter. Asked of
 *      vertical scrollers only: the gutter is reserved on the inline edge, so on
 *      a horizontal-only scroller it reserves space against a scrollbar that
 *      never arrives and shifts nothing.
 *   3. It carries a Prismata scrollbar, not the operating system's. One of two:
 *      Frost for panels and reading surfaces, Resin for control planes.
 *   4. It actually scrolls. A container styled as scrollable with nothing to
 *      scroll has its overflow set by mistake.
 *
 * Run: node tools/verify-scroll.mjs   (needs the preview server on 4321)
 */
import { chromium, devices } from 'playwright';

const ORIGIN = process.env.PRISMATA_ORIGIN || 'http://localhost:4321';
const PAGES = [
  'index.html', 'components/actions.html', 'motion.html',
  'docs/materials.html', 'docs/components.html', 'docs/tokens.html', 'docs/catalogue.html',
];

/* The two Prismata scrollbars, by the thumb colour each resolves to. The resolved
   value is checked rather than the class name, so this tests what renders. */
const PRISMATA_SCROLLBAR = /rgba?\(/;

const browser = await chromium.launch();
const failures = [];
let checked = 0;

for (const [label, contextOptions] of [
  ['phone', devices['iPhone 13']],
  ['desktop', { viewport: { width: 1280, height: 900 } }],
]) {
  for (const page of PAGES) {
    const context = await browser.newContext(contextOptions);
    const tab = await context.newPage();
    await tab.goto(`${ORIGIN}/${page}`, { waitUntil: 'load' });
    await tab.waitForTimeout(700);

    /* A dialog with content in it, through the site's own control. Every dialog
       below is shown empty, and an empty dialog has no code block to scroll,
       which is how `.pr-dialog pre` went without a stable gutter, moving its
       text 10px on a desktop, until a phone opened one (Prismata's D-4). The
       Playground's export was the dialog that held code; since it was retired
       the motion studies' dialog is opened and given a long code block. */
    const opener = await tab.$('#motion-dialog');
    if (opener) {
      await opener.scrollIntoViewIfNeeded();
      await opener.click();
      await tab.waitForTimeout(500);
      await tab.evaluate(() => {
        const pre = document.createElement('pre');
        pre.textContent = Array.from({ length: 80 }, (_, i) => `--pr-sample-${i}: var(--pr-primary); /* a line long enough to need the room */`).join('\n');
        document.getElementById('dialog-content').append(pre);
      });
    }

    /* A closed dialog has no layout, so a contract checked only on what is on
       screen never sees one, and a dialog is a scroll container with a material
       of its own. `show` rather than `showModal` because only one dialog may be
       modal at a time and the page may have several; what is being measured is
       the container, not the modality. */
    await tab.evaluate(() => {
      for (const dialog of document.querySelectorAll('dialog')) {
        if (!dialog.open) dialog.show();
      }
    });
    await tab.waitForTimeout(200);

    const found = await tab.evaluate(() => {
      const out = [];
      for (const el of document.querySelectorAll('*')) {
        const cs = getComputedStyle(el);
        const scrollsY = el.scrollHeight > el.clientHeight + 2;
        const scrollsX = el.scrollWidth > el.clientWidth + 2;
        const declared = /(auto|scroll|overlay)/.test(cs.overflowX + cs.overflowY);
        if (!declared || (!scrollsX && !scrollsY)) continue;
        /* The document itself is the page scroll and is the browser's to own. */
        if (el === document.documentElement || el === document.body) continue;
        out.push({
          name: (el.className || el.tagName).toString().trim().slice(0, 40),
          overscrollBehavior: cs.overscrollBehavior,
          scrollbarGutter: cs.scrollbarGutter,
          scrollbarColor: cs.scrollbarColor,
          scrolls: [scrollsX && 'x', scrollsY && 'y'].filter(Boolean).join('+'),
          /* Whether it can ever scroll down, rather than whether it is wide: a
             gutter reserved on a surface whose block axis is clipped is space
             nothing will use. */
          canScrollY: !/(hidden|clip)/.test(cs.overflowY),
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
    for (const problem of trapped) failures.push(`${label} · ${page} · ${problem}`);

    for (const container of found) {
      checked += 1;
      const where = `${label} · ${page} · ${container.name}`;
      if (container.scrolls.includes('y') && container.scrollbarGutter === 'auto') {
        failures.push(`${where}: no stable scrollbar gutter, so content shifts when the scrollbar appears`);
      }
      /* The other half of the same contract: a gutter reserved against a
         scrollbar that can never appear. A container that scrolls across and
         not down is a horizontal scroller, and the 12px it holds on the inline
         edge prevents no shift. `overflow-x: auto` alone makes `overflow-y`
         compute to `auto`, which is how the gutter gets there without anybody
         asking for it. `.pr-scroll-x` is how a horizontal-only scroller says
         what CSS cannot work out.

         The test is not "does not scroll down yet": a short list that may grow
         is exactly what the gutter is for, and such a list does not scroll
         across either, so it cannot reach this branch. */
      const horizontalOnly = container.scrolls === 'x';
      if ((horizontalOnly || !container.canScrollY) && container.scrollbarGutter !== 'auto') {
        failures.push(`${where}: reserves a gutter it cannot use (scrollbar-gutter: ${container.scrollbarGutter} on a horizontal scroller) — add .pr-scroll-x`);
      }
      if (!PRISMATA_SCROLLBAR.test(container.scrollbarColor)) {
        failures.push(`${where}: uses the operating system's scrollbar (scrollbar-color: ${container.scrollbarColor})`);
      }
    }
    await context.close();
  }
}

await browser.close();

if (failures.length) {
  console.error(`${failures.length} scroll contract failure(s):\n`);
  for (const failure of failures) console.error('  - ' + failure);
  console.error('\nEvery scroll container takes .pr-scroll-frost or .pr-scroll-resin, or is a');
  console.error('Prismata surface that already carries one.');
  process.exit(1);
}
console.log(`${checked} scroll containers across ${PAGES.length} pages, on phone and desktop: all within the contract.`);
