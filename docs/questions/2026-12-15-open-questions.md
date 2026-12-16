# Open questions, 15 December 2026

Answer as `1A 2A 3B 4Z: ...`. A question you skip stays open.

## 1. Are these all your requirements for the site?
The search found two passages, now in `docs/requirements.md`. The first is your 8 December
brief: "rich with visual aids and previews", like Material Design, Fluent 2 and Spectrum, not a
component-library site. The second is today's message: Material, Ant Design, Fluent 2 and
Tailwind; not MUI, Mantine or PrimeReact; attractive enough that people want to use it. Ruling
10A adds: study the reference sites closely, then show two or three directions in Sketch.
- **A (recommended):** These are all of them. Start the study and the Sketch directions now.
- **B:** There are more. We'll send them before you start.
- **Z:** In your own words.

## 2. Does the redesign replace the in-place 4.0 upgrade of the site?
The Stage 7 plan upgrades the current site to core 4.0 (overlay switcher, atmosphere 15–100,
eight palettes, state matrices). The redesign would then replace that site.
- **A (recommended):** The redesign replaces it. The 4.0 content (overlays, palettes, states,
  atmosphere) is built once, into the new site.
- **B:** Upgrade the current site to 4.0 now, so it is correct in the meantime, then redesign.
- **Z:** In your own words.

## 3. What licence goes with "free with attribution"?
Core has no licence of its own (only third-party notices), React is MIT, and this site has
none. Google ships Material's code under Apache 2.0 and its documentation under CC BY 4.0.
The site will state this publicly, so it needs your word.
- **A (recommended):** Code MIT (as React is today), and documentation, pictures and Sketch
  files CC BY 4.0 (attribution required).
- **B:** Code Apache 2.0 and documentation CC BY 4.0, as Google does.
- **C:** CC BY 4.0 for everything.
- **Z:** In your own words.

## 4. Does the site present every platform?
Prismata's core is platform-agnostic (web, iOS, macOS, tvOS, Android, Windows, Linux, TVs).
Material and Fluent show each platform's guidance side by side.
- **A (recommended):** Yes. Each page shows the design once, then how each platform carries it,
  with "coming soon" where a library isn't out yet.
- **B:** The web first; other platforms when their libraries ship.
- **Z:** In your own words.

## 5. Keep the docs hero chip fix in React PR #30?
Commit `15a36f1` redraws the React docs homepage chip exactly as you approved it (Frost frame,
raised Haze, dipped Alpha tag), measured at 2×. It was made before you put the React docs
site out of scope.
- **A (recommended):** Keep it. It is the one break the baseline names, and it is done.
- **B:** Drop it from the PR. The docs site waits for the whole library.
- **Z:** In your own words.

## 6. Badge and keyboard key: Frost frame or Resin?
Static Haze takes a Frost frame (R-9, R-10), and chips now follow that. Badge and Kbd are
static but wear a Resin frame, and core's components.md says both things (line 77: Resin for
labels, tags, badges and keys; line 124: Frost for static labels).
- **A (recommended):** Frost (`.pr-frost-haze`, `.count` for badges), and core's line 77 is
  corrected to match.
- **B:** Keep Resin for compact elements; core's line 124 is narrowed to say so.
- **Z:** In your own words.

## 7. Does `parity.json` get a per-platform availability column?
Stage 6 put availability (B-8: prismata, native-styled, native-substitute, platform-only,
not-applicable) in the per-OS registers, `platforms/<os>.json`. The B-8 design also sketched
it, with a "drawn in Sketch" column, inside `parity.json`, whose columns are libraries (a
SwiftUI column covers iOS, macOS and tvOS).
- **A (recommended):** Keep availability in the registers only. `parity.json` stays build
  status, and the catalogue page shows both together.
- **B:** Add both columns to `parity.json`, one per library, resolved from the registers.
- **Z:** In your own words.

## Answers (Meridian, 16 December 2026)

> 1A, 2A: use /hallmark:hallmark /taste-skill:design-taste-frontend /anti-ui-slop after your research when designing the site to make sure the site is beautiful, innovative, and unique, 3A, 4A with link buttons to the other component library's docs sites (and a coming soon button for those that don't have a link yet), 5B as much of the hero chip fix will be addressed naturally when we have a separate agent update Prismata React, 6A, 7A
