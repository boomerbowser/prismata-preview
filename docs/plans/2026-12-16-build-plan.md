# Build plan: the Prismata Design System website (design 5)

**Status: approved by Meridian on 16 December 2026, every question answered A ("Approve, all A", `design/REVIEW.md`).**
then. The design was approved on 16 December 2026 ("Approve the design", `design/REVIEW.md`).

What is built: direction A with the depth meter card, as drawn in `design/site-a.sketch`
(exports v6). The requirements are in `docs/requirements.md`, the design contract and
Claude's calls in `design/NOTES.md`.

## What the site must be when this plan is done

- It reads as a design system's site (Material, Fluent 2, Spectrum, Ant Design, Tailwind),
  rich with pictures and previews, and attractive enough that people want to use Prismata.
- Its pages match the approved boards at 1440, 768 and 390, light and dark, with the same
  materials, the same depth meter card and the same copy.
- It shows Prismata 4.0: eight palettes, both modes, five overlays, atmosphere 15 to 100,
  the neumorphic states (hover convex, pressed concave).
- It works on a phone as well as on a desktop. Responsive design is one of Meridian's
  pillars of accessible software (16 December), so every page is checked at 1440, 1024,
  768, 390 and 320.
- Every platform is shown as an equal (4A), and the footer carries the licence (3A).

## The pages

| Page | Board | Built from |
|---|---|---|
| Home | Home, desktop, tablet and phone | The hero, the depth meter card (live: hover and press bend it), the palette picker, the doors to Foundations, Components, Platforms and Get started |
| Foundations | Foundations, desktop and phone | Eight tiles (Materials, Colour, Type, Elevation, Motion, Spacing, Atmosphere, Overlays), each with a live specimen; each opens its topic page |
| A foundation topic | Button page layout (rail, title, sections) | The current chapter for that topic, under a picture-first opening; tables move below the pictures |
| Components | The Button page | One page per component the baseline draws: a large live specimen with its states, then usage, then the Availability block (one row per library, its status, a link button or a disabled "Coming soon") |
| Platforms | Platforms, desktop and phone | A card per library from `core/libraries/parity.json` and `src/data/library-versions.json` |
| Get started | Get started, desktop and phone | Three steps with copyable code, then the three doors |
| Footer | Footer, desktop and phone | The licence line and the site's links |

The pages that exist today and have no board (Playground, Motion studies, the catalogue,
component motion, Verification, the motion runtime checks) keep working and move under
the new shell. Question 3 asks where they go.

## Stages

Each stage ends with its checks passing and a commit on a branch of its own off
`design/site-redesign`. The plan stops for Meridian where a stage says so.

### Stage 1: the dependency

- Pin `@prismata/core` to `4.0.0-alpha.2` once PR boomerbowser/prismata#39 is merged and CI
  has published it (question 2).
- Run `npm test` and the browser checks on today's pages against 4.0 and fix what 4.0
  breaks (the overlay names, the eight palettes, atmosphere 15 to 100). Nothing is
  redesigned in this stage.
- Check: `npm test`, `verify:hydration`, `verify:behaviour`.

### Stage 2: the shell

- `src/shell/`: the Frost header with the four doors and Search, the phone header, the
  doc rail with its raised current row, the footer with the licence line.
- `src/site.js`: the new index (sections and order as the table above, plus question 3).
- The page container is capped and centred; the gutters grow past 1440.
- Check: every page renders in the new shell with scripting off and hydrates cleanly; the
  header and the rail work by keyboard; the focus ring shows only on keyboard focus.

### Stage 3: Home

- The hero, the depth meter card and the palette picker, built from Prismata's classes
  (`pr-frost`, `pr-resin`, `pr-haze` raised and dipped, `pr-stone`) with no material CSS of
  the site's own.
- The card's states are live: hovering "Copy link" bends it convex, pressing "Share" bends
  it concave, and the meter column follows. Nothing moves at rest.
- Desktop: the meter column beside the card. Phone: the meters inline above each layer.
- Check: the hero's headline, sentence and action visible at 1280x800; the depth card read
  against the board at 1440, 768 and 390 in both modes.

### Stage 4: Foundations and the topic pages

- The Foundations grid (four a row on a desktop, one on a phone) with a live specimen in
  each tile.
- Each topic page opens with pictures and previews, and the current chapter text follows.
  Chapters still come from `@prismata/core` (they are not copied into the site).

### Stage 5: Components

- The component page template from the Button board: specimen, states, usage, Availability.
- Built for each component the baseline draws (question 4); the catalogue keeps the rest.
- Availability reads the library rows from one data file, so a library that gains a docs
  site changes one line.

### Stage 6: Platforms and Get started

- Platform cards with status and the docs link or "Coming soon".
- Get started's three steps; each code block on raised Haze with a Copy button that says
  "Copied" through Prismata's announcer, without a chatty announcement.

### Stage 7: checks, then stop for Meridian

- Each page captured at the board sizes, light and dark, and put
  beside its export on the companion page.
- A browser version of `design/tools/measure-spacing.py` reads every text's
  distance to its surface's edge on every page; nothing under the floors.
- Dark mode is reviewed whole: text on every ground, the edges, the focus ring, in Graphite
  and in the most and least colourful palettes.
- Every page at 1440, 1024, 768, 390 and 320, nothing past the screen, targets at least
  44pt.
- The site's own checks: `npm test`, `verify:hydration`, `verify:behaviour`,
  `verify:interactions`, `verify:forced-colours`, `verify:scroll`, `verify:visual` with new
  baselines (question 5).
- The design skills' finish gates: Hallmark's `sloplint --render` and anti-ui-slop's finish
  review on the built pages.
- A Vercel preview deployment of the branch; production is not touched.
- Then a PR from `design/site-redesign` into `main`, left open for Meridian.

## Decisions that need Meridian's word

1. **Stack.** A (recommended): keep the Vue 3 static build. It already renders every page
   with scripting off, hydrates, and has its checks. B: start over in another framework.
   Z: in your own words.
2. **Which core.** A (recommended): wait for PR #39 to be merged and 4.0.0-alpha.2 to be
   published, then pin it. Stages 2 to 6 can be built against the packed tarball meanwhile.
   B: build against alpha.1 and update later. Z: in your own words.
3. **The pages without a board.** A (recommended): Playground and Motion studies stay as
   tools, reached from their topic pages (Colour and Motion) and the footer; the catalogue
   and component motion move under Components; Verification and the runtime checks move
   to the footer as Evidence. B: draw them in Sketch first, as a design 5b. Z: in your own
   words.
4. **Which components get pages.** A (recommended): the components the baseline draws
   now, each with the full template; the catalogue lists the others with their availability.
   B: a generated page for every catalogue entry. Z: in your own words.
5. **Visual baselines.** The site's frame baselines show today's design and will all fail.
   A (recommended): replace them with new captures once Stage 7's review passes, in one
   commit that names why. B: keep the old ones until Meridian has looked at the new site.
   Z: in your own words.
6. **Baseline needs.** The record has no display size above 32pt, no code face, no site
   header and no footer. A (recommended): build them in the site as the boards draw them,
   labelled as stand-ins, and list each in core's handoff as a baseline need. B: wait for the
   baseline to draw them first. Z: in your own words.
7. **Responsive design in core's principles** (open from the last batch). A (recommended):
   add it to `principles.md` as a Prismata tenet in its own PR, with platform-only software
   excepted, in Meridian's words. B: keep it to this site for now. Z: in your own words.

Answer as `1A 2A 3B …`; any question you skip stays open.
