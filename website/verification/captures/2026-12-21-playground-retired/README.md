# The frame set after the Playground was retired

Captured 21 December 2026 from the site built against `@prismata/core` 4.0.0, with

    npm run build && npm run serve
    node tools/capture-frames.mjs --out website/verification/captures/2026-12-21-playground-retired

These are the twenty-three frames of [`frames.json`](../../frames.json), taken the same way as
[the set from earlier today](../2026-12-21-header-and-categories/README.md).

## What changed and why

Meridian retired the Playground on 21 December 2026. Eleven frames photographed it, so each
was moved to a page that stays and kept the reason it exists:

- `playground-light`, `-dark`, `-rtl` and `-narrow` are now `category-light`, `-dark`, `-rtl`
  and `-narrow`, on the Actions category page.
- `playground-reduced-transparency` and `-opaque` are now `category-reduced-transparency` and
  `-opaque`, and with `components-light`, `forced-colours-light` and `forced-colours-dark` they
  photograph the Navigation category, which holds the most selected states: a dock, tabs,
  pagination and a stepper.
- The three `focus-ring` frames focus the header's light/dark toggle on the Actions page in
  place of the Playground's dialog button.

`motion` changed because its rail no longer lists the Playground. Nothing else in it moved.

The other ten frames are identical to the earlier set, pixel for pixel. That matters because
the Playground's styles were removed from `site.css` and `controls.css` in the same change, and
those ten pages would have shown it if a removed rule had still been in use.

No frame shows a defect. In the right-to-left frame the full stops sit at the start of each
English sentence; that is how a browser lays out left-to-right text in a right-to-left page,
and the Playground's frame did the same.

The desk set (`validation/baselines`) is this capture. The runner's set
(`validation/baselines-ci`) comes from the *Capture runner baselines* workflow on the same
commit, as its README requires.
