# DESIGN

## Concept card

**Idea** — The site is a thermal survey report. It does not describe a grant
list, it shows where a house loses heat, and then shows the order that closes
those routes.

**Metaphor** — A building survey: a technical drawing, annotated in mono,
measuring something you cannot see.

**Signature** — The heat-loss figure in section 02. One state variable drives
three escape routes (roof, wall, window). As you read each chapter the plumes
close, a cold insulation layer appears, and the interior warms. One driver, no
scroll hijacking, no pinning.

**Emotion** — First three seconds: "this was made by someone who understands
houses", not "this is a startup landing page".

**Motion verb** — Seal. Things close, snap into place and settle. Nothing
bounces, nothing floats. Sweeps run bottom to top, 420ms, `ease-seal`
(`cubic-bezier(0.2, 0.8, 0.2, 1)`).

**Screenshot** — The half-sealed house with three plumes, one of them gone, and
the mono readout underneath.

## System

**Palette** — `ground #0B0E10`, `raised #12171A`, `ink #F4F1EA`,
`muted #9AA5A9`, `line #263035`, `heat #FF6A1A`, `cold #63C6DE`.
Measured contrast: ink/ground 16.9:1, muted/ground 7.7:1, heat/ground 6.7:1,
ground/heat 6.7:1. Every text pairing on the site clears AA.

**Type** — Bricolage Grotesque (display, tracking -0.035em, leading 0.98 for
display sizes), IBM Plex Sans (body, 15 to 17px, leading 1.6), IBM Plex Mono
(all labels, figures and metadata, uppercase, tracking 0.14em, 11px).
Three roles, one superfamily plus one display face.

**Grid** — 12 columns, max 1240px, 20/32px gutters. Every section is a
`2 + 10` split: a mono rail on the left carrying a section number and a word,
content starting at column 3. Sections vary their internal composition: hero is
7/5, premise is a 26ch statement over two prose columns, method is figure +
chapters, output is a list, catalogue is a dense index.

**Shape** — Zero radius on everything except inline focus rings. Borders are
1px `line`. No shadows, no cards, no glass.

**Idle state** — The escaping plumes drift 3.5px on a 2.8s loop, paused under
`prefers-reduced-motion`. This is the only motion at rest.

## Rules for Phase 2 and beyond

1. No cards. Group with hairlines, a rail, and column alignment.
2. No rounded corners, no shadows, no blurred surfaces.
3. Mono for metadata only. Never set a paragraph in mono.
4. A euro figure may only render through `VerifiedFigure`.
5. No em or en dashes in visible copy.
6. Section numbering is allowed because the report is a sequence.
7. New sections follow the 2 + 10 rail, unless there is a reason not to.
8. Dark ground is the product. Do not add a light theme without re-checking
   every contrast pair.
