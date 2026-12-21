# The frame set under `@prismata/core` 4.0.0

Captured 20 December 2026 from the site built against the published `@prismata/core` 4.0.0,
with

    npm run build && npm run serve
    node tools/capture-frames.mjs --out website/verification/captures/2026-12-20-prismata-4.0.0

These are the twenty-three frames of [`frames.json`](../../frames.json), taken the same way as
[the 3.2.1 set](../2026-12-03-prismata-3.2.1/README.md).

## Why every baseline was replaced on this date

The baselines were last blessed on 1 and 3 December, from the site built on core 3.2.1. Between
that build and this one stand the site's redesign (pull request #19) and Prismata 4.0. Every
frame moved:
- the navigation is the redesign's: Foundations, Components, Platforms and Get started, with
  search;
- the front page is the redesign's;
- the Playground and Motion pages carry the tools sidebar;
- the Foundations pages are the eight Meridian set on 20 December;
- every material, state and component follows the Sketch baseline through core 4.0.

No frame shows a defect. Each was looked at against the 3.2.1 frame. One frame needed a fix
before it could be blessed: `icons`. With the Foundations restructure, Icons moved into the
Typography & Icons page, and `docs/icons.html` became a Vercel redirect that the gate's local
server does not follow. The frame now opens `docs/typography.html` at `#icons`, the section it
guards.

The desk set (`validation/baselines`) is this capture. The runner's set
(`validation/baselines-ci`) comes from the *Capture runner baselines* workflow on the same
commit, as its README requires.
