# Design 5 review: Meridian's words, verbatim

## 16 December 2026: the directions (in answer to "Which direction should the next pass refine?")

> Refine A as we've chosen that one (we don't like the overlay example and the control bar as we find it too busy). Find an example that shows the relationship between materials and Prismata's neumorphic effects well while also being adaptable to mobile phones viewing the site (responsive design should be one of Prismata's core tenants, not that it revolves around responsive design but that it considers responsive design one of the pillars of accessible software (with of course the exception of platform-only software) and integrates it in kind)

- A, The prism, is chosen. B's overlay example and its control bar are set aside as too busy.
- Next: an example that shows how the materials and the neumorphic effects relate, and that
  adapts to phones.
- Responsive design, as one of the pillars of accessible software, is to be one of Prismata's
  core tenets (platform-only software excepted). For this site it applies now; carrying it into
  core's principles is put to Meridian as a question, not assumed.

## 16 December 2026: the card (in answer to "Draw A's remaining pages next, or revise the card first?")

> Revise the card first

- No change was named, so the card is redrawn as options side by side, each a refinement of the
  same card (it was liked), with a recommendation.

## 16 December 2026: the card (in answer to "Which card goes into the home page?")

> Depth meter

- Option 2, the depth meter, goes into the home page: the card without labels and a meter
  column beside it on wide screens, the meters inline above each layer on a phone.
- Read with the earlier "Revise the card first": the remaining pages of A follow.

## 16 December 2026: every page of A (in answer to "Do you approve the design so I can write the build plan, or do you want changes first?")

> Approve the design

- Direction A, with the depth meter card, is approved as drawn: Home (desktop, tablet, phone),
  the Button page, Foundations, Platforms, Get started and the footer, light and dark
  (`design/site-a.sketch`, exports v6).
- Next: the build plan, which waits for Meridian's go-ahead before any code changes.
- The second question, whether responsive design goes into core's principles document as a
  Prismata tenet, was not answered and stays open.

## 16 December 2026: the build plan (in answer to "Do you approve the build plan with the recommended answers?")

> Approve, all A

- The plan in `docs/plans/2026-12-16-build-plan.md` is approved, with every question answered A:
  1A keep the Vue 3 static build; 2A wait for PR #39 and 4.0.0-alpha.2, building against the
  packed tarball meanwhile; 3A pages without a board stay as tools and move as listed; 4A full
  pages for the components the baseline draws; 5A replace the visual baselines after Stage 7's
  review; 6A stand-ins in the site, listed in core's handoff as baseline needs; 7A responsive
  design goes into core's principles as a tenet, in its own PR, platform-only software excepted.

## 16 December 2026: the build questions (in answer to `docs/questions/2026-12-16-build-questions.md`)

> For the questions, all recommended

- 1A, 2A, 3A, 4A, 5A, as listed in the questions file.

## 16 December 2026: the alpha.2 bump (in answer to "Shall I add the alpha.2 version bump to #39?")

> Add the bump

## 16 December 2026: copies of baseline images (said while the component pages were being built)

> Is there a reason you keep making copies of Sketch baseline images? You're meant to be establishing the baseline in core, not embedding baseline into core. That'll bloat packages that are already too large

- The export of 2,050 baseline state images for the component pages (answer 1A's "the baseline's
  Sketch export where it does not") was stopped before anything was committed; the images and
  the export tool went to the Trash.
- How a component page shows a component that core has no web markup for yet is put back to
  Meridian.

## 16 December 2026: core implements every component (in answer to "How should a component page show a component that core has no web markup for yet?")

> Core should already have implemented all 284 components (including any more you're implying but not telling us about). Therefore, there should already be live specimens for every single component in Prismata. This is critical because while the other component libraries will have the full baseline for reference, they will look to the core implementation to understand how Prismata's component recipes translate to real components across multiple platforms. That'll already require some platform/library-specific tweaks, so if core is missing implementation schemas for a given component there will be too much iteration per-platform and components will drift. That scenario is unacceptable.

## 16 December 2026: the component model (in answer to "Would you like A, or do you want to talk through B?")

> A

- A platform-neutral component model in the record and core's tokens, generated from the
  baseline and checked against it; every library, the web included, renders it. The web-first
  "element and class" schema is withdrawn. Questions in
  core-next/baseline/questions/2026-12-16-component-implementation.md.

## 16 December 2026: staging and the site (questions 2 and 3 of the component-model batch)

> 2A, 3B as the core site has to be updated to support and display this new implementation schema, and since the preview site is in Vue how it's built will help establish much of the work for Prismata Vue (under Prismata Web)

- 2A: core's component model is its own stage: designed and approved first, then planned, then
  built one category at a time, a PR per category.
- 3B: the site PR is held until core implements all 284; the site renders the model.
