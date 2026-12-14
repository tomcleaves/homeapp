# Design system for The Weekly Table: design

Status: approved by Tom in conversation, 2026-12-14.

## Intent and why

Tom dislikes the current look of the app and wants it to stay consistent as it grows. He chose shadcn/ui for how it looks and works, and wants a place to see *his* version of those components, plus chart components ready before the app needs them, so Claude can build from them in future sessions.

Today the app has an informal system: a sage and amber palette, Fraunces and Work Sans, and shadcn token names in `src/index.css`. The inconsistency is in the details: hard-coded sizes (`text-[16.5px]`, `text-[13px]`, `rounded-[5px]`), per-use height overrides (`h-7`, `h-8`), and one-off colour maps (`SEVERITY_TONE` in `src/components/job-item.tsx`).

## Goals

1. A new visual identity: soft and friendly, with baby pink and baby blue as signature colours.
2. One source of truth: a token set whose names match the shadcn tokens already in `src/index.css`, so adopting it later means swapping values, not rewriting components.
3. A **vision** page on the open Design canvas to browse every part of the system, in light and dark.
4. A written spec in the repo (`docs/design-system.md`) and a token stylesheet that future Claude sessions follow, referenced from `CLAUDE.md`.
5. Research notes explaining why the system is built the way it is.

## Non-goals

- Restyling the live app. The system is delivered beside the app; applying it is a separate request.
- Changing any behaviour, data model or API.
- Building the cost-estimate feature. Charts are shown with sample data only.

## Anti-goals (failure even if it technically works)

- Pastel text or pastel chart lines that are hard to read. Every text and mark colour must meet WCAG AA (4.5:1 text, 3:1 graphics), checked by computation, not by eye.
- Components that exist only on the canvas and can't be reproduced from the repo spec.
- A kit padded with generic SaaS parts the app will never use, shown at full depth.

## Constraints

- Everything stays on Cloudflare's free tier, so no paid services and a modest bundle. Fonts are self-hosted through `@fontsource` (as today), not loaded from a CDN, in the app.
- The canvas format limits the vision page: markup-driven, classic JS, no network except Google Fonts, no script-built DOM. Interactivity has to fit that. Not yet verified in detail; checked while building.
- Tailwind v4 configured in CSS (no `tailwind.config`), shadcn new-york, Radix primitives.
- The app uses `YYYY-MM-DD` date strings and whole-pence money. Calendar and chart samples follow those conventions.

## Approaches considered

- **A. Vision page only.** Fast, but nothing future sessions can read reliably. Rejected.
- **B. Repo spec and tokens only.** Buildable, but Tom can't see his system. Rejected.
- **C. (chosen) Both:** the canvas is for Tom to look at, and the repo spec plus token stylesheet is what Claude builds from. They share one set of token values so they can't drift.

Style directions offered: A crisp, B warm, C soft. Tom chose **C (soft)** with baby pink and baby blue as a bonus. He will share reference sites later; tokens are centralised so a later adjustment is a value change.

## Decisions

**Colour.**
- Blue is the interactive colour (deep blue around `#2F6FB5` for buttons and links; baby blue `#BFE0FF` for tints and selected states).
- Pink is the accent (baby pink `#FFCADB` for today, favourites and highlights; a deeper rose for text on pink).
- Soft slightly cool neutrals, with an ink-indigo for text.
- Status colours (success, warning, danger, info) as pastel and deep pairs, replacing the hand-rolled severity colours.
- Dusky dark mode.
- Pastels are used for surfaces, tints, highlights and chart fills; text, primary buttons and chart lines use deeper steps of the same hues.
- Hex values above are starting points and are validated by script before they are written to the spec.

**Type.** Fredoka for headings, Nunito for UI and numbers, both free and rounded. To verify: tabular figures for money columns.

**Shape and depth.** 16px cards, 12px controls, pill badges, soft tinted shadows.

**Tiers.**
1. Used today: button, input, textarea, checkbox, badge, card, segmented control, native select, notice, chips, nav.
2. Needed soon: table, calendar and date picker, dialog, toast, empty state, skeleton, charts (bar, line, donut, sparkline, estimate vs actual).
3. Generic SaaS reference (command palette, wizards, avatars): shown briefly or left out.

**Vision page (artboards).** Foundations; buttons and inputs; cards, badges, lists and a table; calendar and date picker; overlays, toasts, empty states and loading; charts; the three real pages re-skinned. A light/dark toggle spans them.

**Repo deliverables.**
- `docs/design-system.md`: rules, tokens, component specs, chart rules, do and don't.
- A token stylesheet in `docs/` or `src/` (decided in the plan), not wired into the app.
- `docs/design-research.md`: research notes.
- A short pointer in `CLAUDE.md`.

## Left to the builder

- Exact ramps and contrast results (generated and checked by script).
- Which chart approach to recommend: hand-rolled SVG or the shadcn chart component, which is believed (unverified) to wrap Recharts. Decide after checking bundle cost.
- File layout for the token stylesheet.
- How much interactivity the canvas allows.
