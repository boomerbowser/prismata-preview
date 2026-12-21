# Requirements: the Prismata Design System website (design 5)

Meridian's words, verbatim and dated, for the redesign of this site. The design
(Sketch first, with two or three directions to pick from) is built from this
file and approved before any plan is written (ruling 11A, 8 December 2026).
Nothing here is Claude's paraphrase except the headings and the "Status" notes.

## 15 December 2026

> Yes, we only meant the previous note for the Prismata React docs website. You
> may go ahead with redesigning the Prismata Design System website, but keep in
> mind that we gave a strict set of requirements for the new docs site as it
> needs to read as a design system docs site (comparable to the Material Design,
> AntDesign, and Fluent 2 docs sites, or even the site for TailwindCSS) not a
> component library docs site (comparable to the MUI, Mantine, PrimeReact, etc).
> We listed these requirements somewhere but arent sure if they made it into the
> design system website's redesign plan (please make sure that was created). The
> design system website also has to look attractive to people who browse it so
> they want to use Prismata themselves (whilst it's an in-house design system,
> anyone can use it for free with attribution the same way that people can use
> Google's design system)

The "previous note" it narrows (same day):

> Keep in mind that specifically the Prismata React core site depends on the
> entire Prismata React library being updated to support the new baseline, which
> is a massive undertaking we don't expect you to engage in here.

## 8 December 2026: the organisation brief

From `core/proposals/2026-12-08-organisation-and-distribution.md` (the brief's
bullet on this site):

> The Prismata Design System website needs to be updated to the new baseline,
> and the website itself needs to be redesigned (it's hideous and barely
> resembles a design system documentation website (i.e. the websites for
> Material Design, Fluent 2, and Spectrum by Adobe as an example). It looks more
> like a component library documentation website, which is a waste when the
> design system documentation website should be rich with visual aids and
> previews).

Rulings from the same document that govern how this design is made:

- **10A:** "Both the look and the depth of the React site are wrong. The six
  reference sites are studied closely first, then two or three directions per
  site are shown in Sketch." (The question named Material Design, Fluent 2 and
  Spectrum for this site.)
- **11A:** "Six designs in order, each approved before its plan: ... (5) the
  design system website; (6) the React documentation website. The websites'
  Sketch work can run beside 2 to 4."

## 16 December 2026: answers to the questions of 15 December

> 1A, 2A: use /hallmark:hallmark /taste-skill:design-taste-frontend /anti-ui-slop after your research when designing the site to make sure the site is beautiful, innovative, and unique, 3A, 4A with link buttons to the other component library's docs sites (and a coming soon button for those that don't have a link yet), 5B as much of the hero chip fix will be addressed naturally when we have a separate agent update Prismata React, 6A, 7A

What each letter chose (the questions are in `questions/2026-12-15-open-questions.md`):
- **1A:** these are all the requirements; study the reference sites and draw the
  directions in Sketch now. After the research, design with the Hallmark, taste-skill
  and anti-ui-slop skills, so the site is "beautiful, innovative, and unique".
- **2A:** the redesign replaces the in-place 4.0 upgrade; the 4.0 content (overlays,
  palettes, states, atmosphere) is built once, into the new site.
- **3A:** code MIT; documentation, pictures and Sketch files CC BY 4.0 (attribution).
- **4A:** every platform: each page shows the design once, then how each platform
  carries it, with link buttons to each platform library's own docs site, and a
  "coming soon" button where a library has no site yet.

## Standing rules that apply (from Continuity)

- Sketch first: every design step is built in Sketch; web pages and Artifacts
  are companions, never the design itself (c2ye).
- The Sketch baseline is the acceptance standard; the site shows Prismata 4.0
  as the baseline draws it, all eight palettes, both modes, the five overlays
  (d1os, d7cc, d8ej). "Mirage" names only the family of overlays (R-61).
- Prismata is platform-agnostic: the site presents every platform, not only the
  web (c3xf).
- Motion must be visible, and nothing moves at rest (c12xf; core motion.md).
- Accessibility balanced with comfort (c14qz).

## Status

- **15 December 2026:** no redesign design or plan for this site existed. The
  Stage 7 plan's Task 3 only updates this site's controls to 4.0; it carries
  none of the requirements above. Designs 2 to 4 are not written yet. This file
  is the first step of design 5. Meridian's "strict set of requirements" was
  searched for in core's proposals and baseline, this repository, the archive,
  Continuity and session transcripts; the two passages above are all that was
  found. Anything else Meridian listed is still to be added here.
- Reference set to study (10A plus 15 December): Material Design, Fluent 2,
  Spectrum, Ant Design, Tailwind CSS. Counter-examples: MUI, Mantine, PrimeReact.
