# Design 5: the Prismata Design System website (notes)

**Stage: mockup** (layout, hierarchy, content, flow; light and dark). **Direction A chosen (16 December, REVIEW.md); A refined in `site-a.sketch` (exports/v4, desktop 1440 and phone 390 at 2x).** The three-direction pass stays as history in `site-directions.sketch` and `exports/v3`. Values from the Sketch
baseline record (`core/baseline/record/seed.json`), drawn by the baseline builder's own recipes,
which `Site.sketchplugin` loads rather than copies. Requirements: `docs/requirements.md`.
Study: `design/research.md`.

## Design contract (every direction)

- **Purpose:** persuade, then read. A visitor leaves wanting to use Prismata and knowing where
  to start on their platform. It must read as a design system's site (Material, Fluent 2,
  Spectrum, Ant Design, Tailwind), never a component library's (MUI, Mantine, PrimeReact).
- **The job (Hallmark):** try. The action is "Get started", beside it "Explore the foundations".
- **Signature:** the material itself, live. Every direction's first screen shows Prismata's
  glass bending: a pressed surface concave, a hovered one convex, over Plastic's atmosphere.
- **Doors, not a catalogue:** Foundations · Components · Platforms · Get started. The first
  screen never lists components.
- **Pictures and motion first, tables last.** Values are one click away, never the opening.
- **Platforms as equals (4A):** every component page has an Availability block: one row per
  library with its status and a link button to that library's own docs, or a disabled
  "Coming soon" button where it has none yet.
- **Licence (3A):** the footer says code is MIT and documentation, pictures and Sketch files
  are CC BY 4.0, free to use with attribution.
- **Hallmark floor carried into the build:** no eyebrows or tracked capitals, no invented
  metric or logo wall, no purple-to-blue gradient, headline of seven words or fewer, about 80
  words a screen, hero visible at 1280x800, capped centred container.
- **Real facts only:** eight palettes, five overlays, 284 components in the catalogue, the
  libraries in `core/libraries/parity.json`. Nothing else is claimed.
- **Finish condition:** each board measured against the spacing floors, read in light and dark,
  the neumorphic edge found on every board, the hero inside 1280x800.

## The three directions

| | A · The prism | B · Made of glass | C · The specimen |
|---|---|---|---|
| **First screen** | Dark-first. A large layered object of Prismata's materials (Plastic, Frost, Resin, Haze, Stone) as stacked panes, the way Fluent and Spectrum render theirs, but live: one pane is pressed in. Headline left, object right. | Light-first. The home is a working product composed of Prismata surfaces (a dock, a card, a dialog over Glimmer), and a floating Resin bar re-palettes and re-lights it live, as Ant Design's theme wall does. | Editorial. Huge type and one specimen per screen at large scale: a single button at 4x, its edge light and shade keyed with numbers, as Material's specs. Hairline grid, Tailwind's precision. |
| **Density** | Low; one object, one idea a screen. | Medium; a real composition. | Low; one specimen a screen. |
| **Type / colour** | Manrope display, white on Graphite's dark Plastic; colour comes from the palettes refracting in the object. | Manrope display on Harbor's light Plastic; colour from the product itself. | Manrope display, black on Ember's light Plastic; one warm signal. |
| **Interaction that matters** | Press the object: a pane dips (concave), the palette shifts. | Change palette, overlay or atmosphere and watch the whole product follow. | Step through the states of one specimen (rest, hover convex, pressed concave, loading). |
| **Tradeoff** | The most memorable and the closest to Fluent and Spectrum, but dark-first undersells light mode, and the object is the heaviest thing to render. | The most proof that Prismata works, but the busiest; it must stay a product scene, or it slides toward a component-library showcase. | The calmest and most "design system", but the least instant wow, and it leans on large specimens being drawn perfectly. |

**Recommendation: B, Made of glass.** Its pages are made of the material they document, which none
of the references can do (they render their material as a picture). A and C's best parts can join
it: A's object as the Foundations > Materials opener, C's keyed specimen on every component page.

## Claude's calls (override any)

- **Resting palettes:** A Graphite, B Harbor, C Ember, so each direction is seen in a different
  palette and none rests on violet (taste-skill rule; Hallmark bans purple-to-blue gradients).
  All eight palettes are one click away in every direction; Prism stays Prismata's default.
- **Boards:** for each direction, the home's first screen and a component page (Button) with
  the Availability block, light and dark, at 1440x900.
- **Library rows:** Web (Prismata React, alpha: "Open the React docs"), Rust, SwiftUI, Jetpack
  Compose, Prismata Native (each "Coming soon"). Addresses are filled in at build.

## Baseline needs (not in the record)

- **Display type above 32pt.** The record's scale stops at display 32 (app UI). A site hero needs
  64 to 96pt. Drawn here in Manrope at the record's display weight and tracking, labelled as a
  stand-in size.
- **A site header and footer.** No board in the baseline draws one; drawn as Frost bars (static
  frames on Plastic, R-9, R-10), labelled stand-ins.

## A, refined (16 December)

- **The example:** one Frost card whose depth says what each part is for (R-32, elevation
  carries priority): read on raised Haze, enter in a dipped Haze well inside a Resin shell at
  R-50's rim, act on Resin buttons, convex on hover and concave when pressed. Each layer carries
  a Stone label naming its material and its effect. One column, so the same card is the desktop
  hero's object and, under the headline, the phone's.
- **Responsive (Meridian's tenet):** every page is drawn at 1440 and at a 390pt phone. On a
  phone the header is the wordmark and a Menu button, actions are full width, the palette
  picker takes 28pt swatches, the component tabs scroll sideways, and Availability stacks each
  library's name, line and full-width button. The phone's first 844pt shows the headline, the
  sentence and Get started.
- **Measured** (`tools/measure-spacing.py`, every text to the smallest surface holding it): no
  text closer than 8pt to its surface's edge on any board (the small-element floor; Stone labels
  and the rail row were raised to it).
- **Not yet:** the dark edge read from the file shape by shape, other pages (Foundations,
  Platforms, Get started), the footer with the licence, and tablet width.

## The card, revised (16 December, "Revise the card first")

Two options on the `Card options` page of `site-a.sketch` (exports/v5), each the same card with
plain words and a real task (sharing a palette), at a hero's width (840) and a phone's (390):

- **Option 1, plain words:** a Stone label over each layer: "Raised: to read", "Sinks in: to
  type", "Floats: to press".
- **Option 2, depth meter (recommended):** on a desktop the card has no labels; a column beside
  it reads each part's depth on a five-step meter (sinks in, flat, raised, panel, floats: the
  record's rest levels, `neumorphicMotion.ruled.restLevel`, with dipped below). On a phone the
  meters move inline above each layer.
- **Dropped, an exploded card:** lifting the Frost frame away from its content put Haze and Stone
  over Plastic (R-10), and keeping them inside cut them under the 16pt floor.
- Measured: no text closer than 8pt to its surface on any card board.

## Every page of A (16 December, after "Depth meter")

On `site-a.sketch` (exports/v6, 2x): the home page with the depth meter card at desktop, tablet
(768) and phone, and on the page `A other pages` Foundations, Platforms, Get started and the
footer at desktop and phone, light and dark.

- **Foundations:** eight topics, each a Frost tile with a live specimen (each pair allowed on Frost
  as a frame). Four a row on a desktop, one a row on a phone.
- **Platforms:** a card per library (what it runs on, its name, its status, its docs link or a
  disabled Coming soon).
- **Get started:** three steps (pick a platform, install, wrap the app), the code on raised Haze
  with a Copy button, then three doors on Resin (links are interactive, R-9).
- **Footer:** the licence line (3A).
- Measured: on all 34 boards no text is closer than 8pt to its surface's edge.
- **Baseline needs added:** a code face (code is set in Manrope here), and the footer.
