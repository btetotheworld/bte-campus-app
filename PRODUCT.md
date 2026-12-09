# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary (public pages): Christian students on Nigerian university, polytechnic and college campuses, usually on a phone, deciding whether there is a BTE Campus chapter at their campus to join, or whether to apply to start one. Confirmed by the founder team on 2026-12-09.

Secondary: campus fellowships that host chapters, and BTE staff (program coordinator, founder) who run cohorts in the signed-in app.

## Product Purpose

BTE Campus is the university arm of Believers Tech Expo (BTE): student chapters on Nigerian campuses, hosted by partner fellowships, as a path from student to builder. The platform runs recruitment (cohorts, applications, interviews, approval gates) and chapter life (meetings, build logs, submissions, succession) for BTE staff, and gives visitors a public way in.

Success on the public pages: a student finds out within seconds whether their campus has a chapter, and either joins it or starts a lead application.

## Positioning

Each chapter is hosted by a partner fellowship on its campus, and is run by a pair of students, a campus lead and an assistant lead, with BTE's program coordinator supporting every chapter. The pair is chosen so the chapter outlives the students who started it (succession is built in).

## Operating Context

- Recruitment runs in yearly cohorts with an application window (open and close dates). Outside the window the public site says applications are closed and gives the next dates.
- Starting or saving anything requires a BTE ID sign-in. Visitors can read, never create.
- Chapters meet four times a term; the lead publishes all four dates in week one. Members post build logs.
- Pattern reference for public UX: Google Developer Groups on Campus (check the directory first, join an existing chapter, or apply to start one). Borrow patterns only, never its name, colours, mark or drawings.

## Capabilities and Constraints

- Public routes: `/` home, `/campuses` finder (campuses with an active chapter: name and city only), `/apply` lead application landing, `/apply/application` signed-in draft.
- The design system in `docs/DESIGN_SYSTEM.md` is binding for the signed-in app. The public surface may extend it under register entry D-006 (approved direction on 2026-12-09: keep Archivo, navy and ember; add a small set of public-only tokens such as larger display sizes, larger ember colour blocks and 8px radius on photos and cards).
- Copy rules (AGENTS.md section 6): full sentences, sentence case, no em dashes, no promises about investors, publication, ranking or badges.

## Brand Commitments

- Name: BTE Campus, part of Believers Tech Expo. Logo component in `src/components/bte/logo.tsx`.
- Colours: navy `#2226B7` primary, ember `#FE7C09` accent (never text on white), electric blue excluded from UI.
- Typeface: Archivo, with IBM Plex Mono for metadata only.
- Voice: plain, warm, direct. Faith is part of the identity, stated plainly, never preachy.

## Evidence on Hand

- Real event photos from BTE Lagos 2026: `public/images/campus/main-hall.jpg`, `public/images/auth/startup-session.jpg`. More exist in the sibling `bte-website-2026` project.
- Original doodle line drawings: `src/components/bte/doodle.tsx` (placeholders until a designer draws a set).
- No testimonials, chapter counts, member numbers or outcomes are approved for public use. Do not invent them.

## Product Principles

1. Check the campus list first: join before you start.
2. Every create action needs a BTE ID; visitors only read.
3. Say only what BTE keeps: dates, rules and process, never outcomes.
4. Made by people: real photos and hand-drawn marks over stock and chrome.

## Accessibility & Inclusion

Mobile first on low-end Android phones and slow connections. WCAG 2.2 AA; touch targets 44px (`size="touch"`). Contrast limits in `docs/DESIGN_SYSTEM.md` section 2 are constraints.
