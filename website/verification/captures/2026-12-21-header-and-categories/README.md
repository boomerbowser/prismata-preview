# The frame set after the header's appearance controls

Captured 21 December 2026 from the site built against `@prismata/core` 4.0.0, with

    npm run build && npm run serve
    node tools/capture-frames.mjs --out website/verification/captures/2026-12-21-header-and-categories

These are the twenty-three frames of [`frames.json`](../../frames.json), taken the same way as
[the 4.0.0 set](../2026-12-20-prismata-4.0.0/README.md).

## Why every baseline was replaced on this date

Twenty of the frames show the header, and the header gained two round controls after Search:
the palette menu's button, its dot in the palette's primary colour, and the light/dark toggle.
On a phone they sit before Menu. The `catalogue` frame also shows the Components rail, which
now lists Overview, the fourteen component categories, Component motion and Full catalogue in
place of Overview, Button, Catalogue and Component motion. The other three frames
(`haze-in-resin`, `scrollbar-resin`, `scrollbar-frost`) show no header and did not change.

No frame shows a defect. All twenty-three were looked at against the 4.0.0 frames. One defect
was fixed before blessing: in forced colours the palette button's dot was painted over, so it
now keeps its colour inside a system-coloured ring.

The desk set (`validation/baselines`) is this capture. The runner's set
(`validation/baselines-ci`) comes from the *Capture runner baselines* workflow on the same
commit, as its README requires.
