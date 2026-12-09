---
name: BTE Campus public surface
description: Real BTE event photos under navy panels; the campus list is the proof and the search is the hero.
colors:
  navy: "#2226B7"
  navy-hover: "color-mix(in oklab, #2226B7 92%, #1A1A1A)"
  ember: "#FE7C09"
  white: "#FFFFFF"
  ink: "#1A1A1A"
  ink-secondary: "#4A4A48"
  ink-muted: "#6B6B6B"
  border: "#E2E2DE"
  surface: "#F7F7F5"
typography:
  hero:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "64px"
    fontWeight: 600
    lineHeight: "68px"
    letterSpacing: "-0.02em"
  display:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "40px"
    fontWeight: 600
    lineHeight: "48px"
  h1:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 600
    lineHeight: "38px"
  h2:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 600
    lineHeight: "30px"
  h3:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: "26px"
  body-lg:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "26px"
  body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: "24px"
rounded:
  sm: "2px"
  default: "4px"
  public: "8px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "6": "24px"
  "8": "32px"
  "10": "40px"
  "12": "48px"
  "16": "64px"
  "24": "96px"
components:
  hero-panel:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.white}"
    rounded: "{rounded.public}"
    padding: "40px"
  button-on-navy:
    backgroundColor: "{colors.white}"
    textColor: "{colors.navy}"
    typography: "{typography.body}"
    rounded: "{rounded.public}"
    height: "44px"
    padding: "0 24px"
  button-primary:
    backgroundColor: "{colors.navy}"
    textColor: "{colors.white}"
    typography: "{typography.body}"
    rounded: "{rounded.public}"
    height: "44px"
    padding: "0 24px"
  search-input:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
    rounded: "{rounded.public}"
    height: "44px"
    padding: "0 16px"
  ember-block:
    backgroundColor: "{colors.ember}"
    textColor: "{colors.ink}"
    rounded: "{rounded.public}"
    padding: "48px"
---

# Design System: BTE Campus public surface

Scope: the public pages only (`/`, `/campuses`, `/apply`). The binding design system for the whole product is `docs/DESIGN_SYSTEM.md`; this file records how the public surface extends it under register entry D-006 (`docs/design/handoff/D-006/`). Where they disagree, `docs/DESIGN_SYSTEM.md` wins, and a change to either needs a human's approval.

## Overview

**Creative North Star: "The campus list is the proof"**

A student on a phone should see real people at a BTE event, read one line about what a chapter is, and either find their campus or start one. The page leads with that action in working form: a campus search and the live list of campuses that have a chapter, set on solid navy panels over a full-width event photo.

Everything around the hero stays quiet: ruled lists instead of cards, one photo per section, one ember block to close.

**Key Characteristics:**

- Full-width BTE Lagos 2026 photo under a subtle navy tint, with navy panels over it.
- White Archivo on navy for every hero; the headline at 64px on large screens.
- The live campus list set large, as the page's proof.
- Ember only as a whole block, with ink text.
- Ruled lists and navy line doodles in place of card grids and icon tiles.

## Colors

### Primary

- **Navy** (`#2226B7`): every hero panel, headings on white, primary buttons. White on navy is 10.35:1.

### Secondary

- **Ember** (`#FE7C09`): one closing block per page, filled, with ink text (6.71:1). Never text, icons or borders on white (2.59:1).

### Neutral

- **White**, **Ink** (`#1A1A1A`), **Ink secondary** (`#4A4A48`), **Border** (`#E2E2DE`). Secondary text on navy is white at 80% opacity, not grey.

### Named Rules

**The One Accent Rule.** Ember appears as one block per page. If a screen already uses ember, nothing else on it uses a semantic colour for emphasis.

**The Tint Rule.** Hero photos sit on navy at 75% opacity, so every photo reads as BTE without a new colour token.

## Typography

Archivo for everything, weights 400 and 600 only. IBM Plex Mono is for metadata in the signed-in app and does not appear on the public surface.

### Hierarchy

- **Hero** (64/68, 600, -0.02em): the home page headline on large screens only. Falls back to Display below `lg`.
- **Display** (40/48, 600): page titles on the finder and apply pages, and the home headline on phones.
- **H1** (30/38, 600): section headings on white, campus names in the finder.
- **H2** (22/30, 600): campus names in the home list, panel headings.
- **Body large** (16/26) and **Body** (15/24): copy, labels, buttons.

**The Size Merge Rule.** `cn()` knows the custom text sizes, so `text-body text-white` keeps both. Add any new size token to `src/lib/utils.ts`, or the merge drops it silently.

## Layout

Content column `max-w-content` (1200px) with 16/24/32px gutters. The hero breaks out to full width (`PublicHero`, `w-screen` centred on the column; the layout clips horizontal overflow). On large screens the home hero fills the screen and its panels sit on a 7/5 grid at the bottom of the photo; on phones the photo is 16:9 on top and the panels stack, with the search inside the first screen.

Sections below the hero alternate a photo and a ruled list on a 12-column grid (5/7, then 7/5), with 96px between sections. Spacing uses only the scale in `globals.css`.

## Elevation & Depth

Flat. Depth comes from navy panels over a photo, never from shadows. The one shadow token in the system (`shadow-floating`) is for floating layers in the app and is not used here.

## Shapes

`radius-public` (8px) on public photos, panels, inputs and buttons. The signed-in app keeps 4px.

## Components

### Buttons

- **On navy:** white fill, navy text, body size, 44px tall, 8px radius, ember focus ring.
- **Primary on ember or white:** navy fill, white text, body size, 44px tall, 8px radius.

### Inputs / Fields

- **Campus search:** white field on navy, 44px, 8px radius, real label above in white, ember focus ring. Submits a GET to `/campuses?q=`.

### Navigation

- Logo left, "Find your campus" and "Sign in" right as underlined navy links, no wrapping on phones.

### Public hero (signature)

- `src/components/bte/public-hero.tsx`: full-width tinted photo, a navy panel for the title and action, and an optional second panel (the campus list on the home page).

## Do's and Don'ts

### Do:

- **Do** lead with the working action: the campus search, not a link to it.
- **Do** use real BTE event photos, with their origin embedded in the file.
- **Do** show real dates and real campuses from the database, never invented numbers.

### Don't:

- **Don't** use a photo whose subject is another organisation's brand or stand.
- **Don't** put a label above a heading; the heading carries its own weight.
- **Don't** build sections from rows of equal cards.
- **Don't** use ember as text, an icon or a border on white.
- **Don't** add a token, radius or type size without a human's approval and an entry in D-006.
