# The frame set under `@prismata/core` 3.2.1

Captured 3 December 2026 from the site built against the published
`@prismata/core` 3.2.1, with

    npm run build && npm run serve
    node tools/capture-frames.mjs --out website/verification/captures/2026-12-03-prismata-3.2.1

These are the twenty-three frames of
[`frames.json`](../../frames.json): Chromium, device scale factor 1, preferences
seeded before the first script runs, fonts awaited, nothing moving. The
Playground's version label and the front page's version line are pinned to
`0.0.0` by the capture, so that a release does not move the frames; the
[preview pictures](../../previews.json) under `website/artifacts/` keep the real
label.

## Why the desk baselines were replaced on this date

`validation/baselines` still held the frames captured between 20 September and
2 October 2026, under the library's earlier name and its versions 2.0.0 to 2.4.0.
Against this build all twenty-three failed, each by more than a tenth of its
pixels, and the two scrollbar frames by their dimensions: the front page, the
navigation, the Vue rewrite and five releases stood between the two. That is a
baseline from another site, not a regression in this one, so the whole desk set
was re-blessed from this build (`node tools/verify-frames.mjs --bless`), and the
gate then passed three times in a row, twenty-three of twenty-three.

The runner's set, `validation/baselines-ci`, is not touched: it was already
captured from 3.2.1 and CI compares against it.

## What each frame shows

| Frame | What it holds |
| --- | --- |
| `playground-light`, `playground-dark` | The primary composition in both modes: material hierarchy, pill geometry, the Stone label backing |
| `components-light` | Control surfaces: dock, segmented control, tabs, fields, table |
| `playground-reduced-transparency`, `playground-opaque` | The operating system's request and the product setting, each drawn with the flat fallback fills |
| `forced-colours-light`, `forced-colours-dark`, `docs-menu-forced-colours` | Forced colours in both palettes, on the Playground and on a chapter |
| `playground-rtl` | Right-to-left |
| `playground-narrow`, `docs-menu-narrow` | 390px, the Playground and a chapter with its menu |
| `overview-light`, `overview-dark` | The front page |
| `motion`, `catalogue`, `icons`, `docs-menu-light` | The motion studies and three chapters |
| `haze-in-resin` | The 80% Haze reading fill inside a Resin shell |
| `focus-ring-light`, `focus-ring-dark`, `focus-ring-forced-colours` | A control that holds keyboard focus |
| `scrollbar-resin`, `scrollbar-frost` | The two scrollbars, painted |

## What this folder replaces

Until this date `website/verification/captures/` held twenty-five folders dated
17 September to 2 October 2026, each recording one change with before and after
pictures of the site as it then was. They described a site and a library that
are no longer what is published, and the verification report linked five of them
as evidence. They were removed with this capture and remain in the repository's
history. The subjects they recorded that the site still has (focus, selection
geometry, cascade layers, right-to-left, reduced effects, forced colours,
scrollbars, Haze in Resin, the type scale) are each held by a frame above or by
a check listed on the [verification report](../../report.html).
