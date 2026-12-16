# Reference study: what makes a site read as a design system (16 December 2026)

Studied live in Chromium at 1440x900: Material Design 3, Fluent 2, Spectrum, Ant Design,
Tailwind CSS (the reference set in `docs/requirements.md`), and today's Prismata site.
Counter-examples named by Meridian (MUI, Mantine, PrimeReact) were studied for the React
docs site in November (`archive/docs-site-redesign/research/`); not repeated here.

## What each does that a component-library site does not

| Site | Home | Inside | What carries it |
|---|---|---|---|
| **Material 3** | Giant type hero ("Material Design") beside a looping video of real product screens; then an editorial grid of large picture cards (news, kits, articles). | Icon rail: Get started, Develop, Foundations, Styles, Components, Blog. Component pages are tabs (Overview, Specs, Guidelines, Accessibility), a large illustrated specimen with a numbered key, and an **Availability & resources** table: one row per platform (design kit, Compose, Flutter, Web) with a status. Style pages open on a motion study, not a table. | Pictures and motion before any code; a voice ("beautiful, usable products"); platforms as equals. |
| **Fluent 2** | Dark; a 3D glass render as the hero; "Let the work flow"; two doors (Design, Develop); the platforms as giant words (Web, iOS, Android, Windows). | A platform switcher in the sidebar re-points every component page to that platform. Design language pages (Material, Elevation, Motion) lead with rendered imagery of the material itself. Component pages end in Resources cards (Storybook, Figma, Web Components). | The material rendered as an object; platforms first-class; resources as linked cards. |
| **Spectrum** | Dark; a floating glass nav panel; a centred hero; a 3D glass render beside a real product screen ("One system, built for every platform" / "Build with Spectrum"). | "Explore components in context": a live specimen with property controls (variant, disabled, pending, size). | Context over catalogue; the specimen is a product, not a grid of buttons. |
| **Ant Design** | Centred hero; a wall of live components composed as a real screen ("Rich components"); "Flexible theme customization" re-themes the wall live. | Design / Development / Components split at the top. | Showing the whole system working together, and theming as a live act. |
| **Tailwind CSS** | Huge type; an engineering grid of hairlines and mono labels; code beside its rendered result; a proof wall of companies. | Docs are reference, but the home sells a feeling: precision. | A strong, ownable visual signature; confidence. |

## What they share (the brief, restated as patterns)

1. **The material or the idea is the hero, rendered as an object** (Fluent's glass, Spectrum's
   prism), never a screenshot of a form.
2. **Doors, not a catalogue:** the home routes to Design and Develop (and Platforms), and the
   first screen never lists components.
3. **Pictures and motion first, tables last.** Foundations pages open on a large visual (a
   motion study, a render, a specimen in context); values and tokens come after, on request.
4. **Platforms as equals,** with per-platform availability and links out (Material's table,
   Fluent's switcher, Spectrum's "every platform"). This is Meridian's 4A.
5. **Components shown in context** (Spectrum, Ant): a specimen is a real product moment with
   controls, not a row of variants.
6. **An editorial layer:** news, kits, articles, written in a voice. It says the system is alive.

## Today's Prismata site against them

- Good: a glass hero that shows the materials over Plastic, and the palette picker beside it.
- Reads as a spec sheet: below the hero, rows of swatch tables (eleven per palette), dense
  nav of six text links, one column, little imagery. Still 3.x: six palettes including
  Amethyst, no overlays, atmosphere to 90.
- No platform story, no doors, no editorial layer, nothing that sells using it.

## What Prismata has that none of them have

The look itself: glass that bends at its edge, neumorphic states (convex on hover, concave on
press), eight palettes, five overlays, a live atmosphere. A design system site whose
**pages are made of the material they document** is the unique angle: every section is a
Prismata surface you can press, re-light and re-palette. The references render their material
as a picture; Prismata can render it live.
