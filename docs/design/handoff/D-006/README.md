# D-006 Public surface and illustration

Status: `draft`. Canonical example: the public home page (`/`) and the campus finder (`/campuses`).

The admin product is tables and forms. The public surface is where a student first meets BTE Campus, so it may feel more like a community and less like a tool. Inspiration: how student developer programmes such as Google Developer Groups on Campus present themselves. Short, direct headings. One clear action per page. Illustration that makes the page feel made by people. We borrow the patterns, never another programme's name, colours, mark or drawings.

This ref changes the design system in steps. Step 1 is built and uses only existing tokens. Later steps change rules in `DESIGN_SYSTEM.md` and need the founder's approval first.

## Step 1: doodles inside the current rules (built)

- **`Doodle`** in `src/components/bte/doodle.tsx`. Original line drawings: spark, code, bulb, plane, squiggle, calendar, notebook, pair, pin.
- **Colour.** Navy line, ember accent fill. White line on a navy surface. Ember is a fill and graphic element here, which section 2 rule 1 allows, and never carries meaning.
- **Decorative only.** Every doodle is `aria-hidden`. If removing it would lose information, it is not a doodle, it is an icon, and Lucide applies (section 9).
- **Static.** No motion. Section 10 forbids decorative animation, and this ref does not change that.
- **Where they go.** Corners of a hero photo, beside a section heading, at the top of a step card, in a navy call-to-action band. At most four in one view, so they decorate rather than crowd.
- **Public surface only.** Never in tables, forms, dialogs or the signed-in shell.
- **Size.** 32, 48, 64 or 80px, from the spacing scale.

## Step 2: public extension (approved and built, 2026-12-09)

Approved in conversation on 2026-12-09: keep Archivo, navy and ember, and add a small set of public-only tokens. The signed-in app is unchanged.

- **Tokens.** `--text-hero` (64 / 68, -0.02em) for the home page headline on large screens. `--radius-public` (8px) for photos, panels and buttons on public pages. Both live in `globals.css` with a comment saying public only.
- **Full-width hero.** `PublicHero` in `src/components/bte/public-hero.tsx`: an event photo edge to edge, with a navy panel over it. Home, finder and apply all use it. The home page fills the screen and puts the live campus list in a second navy panel beside the search.
- **Photos.** Real BTE Lagos 2026 photos from the BTE website's set, in `public/images/campus/`. No photo with another organisation's branding as its subject.
- **Ember blocks.** A closing ember block with ink text on the home page and finder. Ember stays a fill; text on it is ink.
- **No cards for steps.** "How a chapter works" is a ruled list beside a photo, not three equal cards.

## Layout of the public home page

1. Hero: label, display title, one lead sentence, one primary button. A photo from a real BTE event on the right, with doodles at its corners.
2. How it works: three steps, each a surface card with a doodle, an h3 and one sentence.
3. Who runs it: a doodle beside one short paragraph.
4. Call-to-action band: navy surface, white text, secondary button, white and ember doodles.

Every sentence is sourced from the BTE document set or the BTE website's approved copy. AGENTS.md section 6 applies in full.

## Proposed for later steps (needs approval before building)

These change `DESIGN_SYSTEM.md`. Each one is a decision, so none of them is built.

| #   | Change                                                                           | Why                                               | Cost                                                                                                  |
| --- | -------------------------------------------------------------------------------- | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| 2   | Built in step 2 above. Allow larger radius (8px) on public cards and photos only | Softer, more welcoming public pages               | Section 6 calls 4px a brand constraint. This would make it a constraint of the signed-in product only |
| 3   | Add a light ember tint as a section background on public pages                   | Colour per section, as student programme sites do | A new colour token. Must be measured for contrast before use                                          |
| 4   | Photo-led chapter cards in the campus finder, once chapters have photos          | Recognisable campuses, not a plain table          | Needs a chapter photo field and upload (X3)                                                           |
| 5   | A doodle illustration set drawn by a designer, replacing these placeholders      | Consistent hand, more character                   | Design time                                                                                           |

## Not in scope

The signed-in product. Its archetypes (`D-002` to `D-005`) are unchanged.
