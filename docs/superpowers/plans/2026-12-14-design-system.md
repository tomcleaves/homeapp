# Design System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver a soft pink-and-blue design system for The Weekly Table as validated tokens, a repo spec Claude builds from, and an interactive "vision" page on the open Design canvas.

**Architecture:** One typed token source (`shared/design/tokens.ts`) feeds a generated stylesheet (`docs/design-tokens.css`). The repo spec cites token names from it, and the canvas artboards link the same stylesheet, so repo and canvas cannot drift. Tests enforce contrast, adoption-compatibility with today's `src/index.css`, and spec/token agreement. The live app is not changed.

**Tech Stack:** TypeScript, Vitest (inside workerd), Tailwind v4 CSS variables, shadcn new-york token names, the Design canvas format (`.dc.html` artboards), `@fontsource` fonts.

**Spec:** `docs/superpowers/specs/2026-12-14-design-system-design.md`

## Global Constraints

- Free tier only. In the app, fonts are self-hosted via `@fontsource-variable/*` (no CDN). On the canvas, only a Google Fonts `css2` link is allowed.
- Token names are the shadcn names already in `src/index.css`, plus additions (`--success`, `--warning`, `--info`, `*-soft`, `--chart-1..5`). Nothing existing is renamed or removed.
- Text meets 4.5:1, graphics and focus rings 3:1, in **both** themes, checked by test, not by eye.
- Pastels are for surfaces, tints and chart fills; text, primary buttons and chart lines use deeper steps.
- Fonts: Fredoka (headings), Nunito (UI and numbers). Shape: 16px cards, 12px controls, pill badges, soft tinted shadows.
- Money is whole pence; dates are `YYYY-MM-DD`. Sample data and rules follow this (`formatPence` is the display rule).
- Do not edit `src/` or install packages. The system ships beside the app.
- Starting hexes (validated, then free to change): blue `#2F6FB5`, baby blue `#BFE0FF`, baby pink `#FFCADB`.
- Canvas rules: `project/` only; one artboard file written and sent at a time; inline styles plus `<helmet>`; real `<button>`/`<input>`/`<label>`; icons as inline stroke SVG; no emoji; no network except step 3's upload URLs and Google Fonts.

## Review Focus

1. **Dark theme passes in light only.** Contrast tests loop over both themes.
2. **Focus ring invisible on tinted surfaces.** Ring vs every surface (background, card, secondary, accent) ≥ 3:1.
3. **Pink and blue chart series look identical to colour-blind viewers.** Series pairwise differ in lightness (ΔL\* ≥ 8), not just hue.
4. **Empty and degenerate data.** Table with zero rows, line chart with one point, donut with total 0, estimate vs actual with a missing estimate: each has a defined empty state.
5. **Long content.** A 120-character job title and recipe name wrap or truncate cleanly in card, list, table row and calendar cell at 390px wide.

---

## File Structure

| File | Responsibility |
|---|---|
| `shared/design/contrast.ts` | Colour maths only: WCAG contrast and CIE lightness |
| `shared/design/tokens.ts` | The single source: ramps, light/dark theme maps, radii, font stacks |
| `shared/design/css.ts` | `tokensToCss()`: renders tokens as `:root` / `.dark` / `@theme inline` CSS |
| `docs/design-tokens.css` | Generated output; committed; drift-tested |
| `scripts/build-design-css.ts` | Writes `docs/design-tokens.css` from `tokensToCss()` |
| `docs/design-research.md` | Sourced research notes and the chart-library decision |
| `docs/design-system.md` | The spec Claude builds from |
| `test/design-*.test.ts` | Contrast, tokens, css, docs checks |
| Canvas `project/*.dc.html` | Seven artboards, plus `project/canvas.json` and an uploaded tokens stylesheet |

---

### Task 1: Research notes

**Files:**
- Create: `docs/design-research.md`

**Interfaces:**
- Produces: a "Decisions" section stating (a) chart approach: hand-rolled SVG vs the shadcn chart component; (b) whether `@fontsource-variable/fredoka` and `@fontsource-variable/nunito` exist and Nunito offers tabular figures. Tasks 2 and 7 read it.

- [ ] **Step 1:** Use `WebSearch` (standard mode) for each topic: shadcn/ui theming and CSS variables; shadcn chart component's underlying library and its size; design-token naming and dark-mode practice in mature systems; WCAG 1.4.3 and 1.4.11; accessible categorical chart palettes. Every claim in the notes ends with its source URL. Anything not found is written as "not verified", not guessed.
- [ ] **Step 2:** Check fonts: `pnpm view @fontsource-variable/fredoka version` and `pnpm view @fontsource-variable/nunito version`; find a source on Nunito's `tnum` support.
- [ ] **Step 3:** Write `docs/design-research.md` with sections: Findings, How the system uses them, Decisions (a, b above), Not verified.
- [ ] **Step 4: Verify:** `grep -c "http" docs/design-research.md` is at least the number of findings, and the Decisions section exists.
- [ ] **Step 5: Commit** (`docs/design-research.md`).

---

### Task 2: Contrast maths and token source (TDD)

**Files:**
- Create: `shared/design/contrast.ts`, `shared/design/tokens.ts`
- Test: `test/design-contrast.test.ts`, `test/design-tokens.test.ts`

**Interfaces:**
- Produces:
  - `hexToRgb(hex: string): [number, number, number]`
  - `contrastRatio(a: string, b: string): number` (WCAG 2.x, symmetric)
  - `lightness(hex: string): number` (CIE L\*, 0–100)
  - `type ThemeName = "light" | "dark"`
  - `type TokenMap = Record<string, string>`: keys include the leading `--`, values are hex
  - `ramps`: named colour ramps (`blue`, `pink`, `neutral`, `success`, `warning`, `danger`), each keyed 50…950
  - `themes: Record<ThemeName, TokenMap>`
  - `radii`, `fontStacks`

- [ ] **Step 1: Write failing tests** in `test/design-contrast.test.ts`: `contrastRatio("#000000","#ffffff")` is 21 (±0.01); `contrastRatio("#777777","#ffffff")` is about 4.48 (±0.05); symmetric; `lightness("#ffffff")` is 100 and `lightness("#000000")` is 0.
- [ ] **Step 2:** Run `pnpm test test/design-contrast.test.ts`; expect FAIL (module missing).
- [ ] **Step 3:** Implement `shared/design/contrast.ts`.
- [ ] **Step 4:** Run; expect PASS.
- [ ] **Step 5: Write failing tests** in `test/design-tokens.test.ts`, each looping `for (const theme of ["light","dark"])`:
  - `text pairs meet 4.5:1`: foreground/background, card-foreground/card, popover-foreground/popover, primary-foreground/primary, secondary-foreground/secondary, accent-foreground/accent, muted-foreground/background and /card.
  - `status colours`: each of success, warning, danger, info: deep vs its `-soft` ≥ 4.5, deep vs background ≥ 4.5. `--destructive` vs background ≥ 4.5.
  - `focus ring`: `--ring` vs background, card, secondary, accent each ≥ 3.
  - `field outline`: `--input` vs card ≥ 3 (WCAG 1.4.11; a deliberate call, field outlines will read darker than card borders).
  - `chart series`: each of `--chart-1..5` vs card ≥ 3, and every pair has `|ΔL*| ≥ 8`.
  - `baby colours exist`: ramps.blue[200] is `#BFE0FF`, ramps.pink[200] is `#FFCADB`.
- [ ] **Step 6:** Run; expect FAIL (tokens missing).
- [ ] **Step 7:** Implement `shared/design/tokens.ts`: define ramps, then map to the theme tokens listed in Global Constraints. Token set must include every name now in `src/index.css`. Adjust deep steps until all tests pass; where a spec hex fails a test, the test wins and the change is noted in a comment.
- [ ] **Step 8:** Run `pnpm test test/design-tokens.test.ts`; expect PASS. Run `pnpm typecheck`; expect clean.
- [ ] **Step 9: Commit.**

---

### Task 3: Generated stylesheet and adoption guard (TDD)

**Files:**
- Create: `shared/design/css.ts`, `scripts/build-design-css.ts`, `docs/design-tokens.css` (generated)
- Test: `test/design-css.test.ts`

**Interfaces:**
- Consumes: `themes`, `radii`, `fontStacks` from `shared/design/tokens.ts`.
- Produces: `tokensToCss(): string`: a `:root {…}` block, a `.dark {…}` block and an `@theme inline {…}` block mapping `--color-*` to the variables, in the same shape as `src/index.css`.

- [ ] **Step 1: Write failing tests:**
  - `defines every token the app uses today`: import `../src/index.css?raw`; every `--name:` declared in its `:root` and `.dark` also appears in `tokensToCss()`, in both blocks.
  - `docs/design-tokens.css is up to date`: `import generated from "../docs/design-tokens.css?raw"`; `expect(generated).toBe(tokensToCss())`.
  - `every theme token has a --color- mapping` (colour tokens only).
- [ ] **Step 2:** Run `pnpm test test/design-css.test.ts`; expect FAIL.
- [ ] **Step 3:** Implement `tokensToCss`. Then write `scripts/build-design-css.ts` to write the string to `docs/design-tokens.css`. Run it with `node scripts/build-design-css.ts` if `node --version` is 22.18 or newer; otherwise `pnpm dlx tsx scripts/build-design-css.ts`.
- [ ] **Step 4:** Run the test file; expect PASS. Run `pnpm test` (all); expect PASS. `pnpm typecheck`; expect clean.
- [ ] **Step 5: Commit** (shared/design/css.ts, script, docs/design-tokens.css, test).

---

### Task 4: The repo spec

**Files:**
- Create: `docs/design-system.md`
- Modify: `CLAUDE.md` (append a short "Design system" section pointing to `docs/design-system.md`, `docs/design-tokens.css`, and stating: new UI uses tokens, never hard-coded sizes or colours)
- Test: `test/design-docs.test.ts`

**Interfaces:**
- Consumes: token names from `docs/design-tokens.css`; Task 1's decisions.
- Produces: the contract the canvas artboards (Tasks 5–11) are built to match.

- [ ] **Step 1: Write failing test** `design-system.md only references real tokens`: import the doc and css with `?raw`; every `--[a-z0-9-]+` in the doc appears in the css. Second test: the doc contains headings `## Colour`, `## Type`, `## Shape and depth`, `## Components`, `## Charts`, `## Dark mode`, `## Do and don't`.
- [ ] **Step 2:** Run; expect FAIL.
- [ ] **Step 3:** Write the doc. Sections: principles; colour roles (which token for what: pastel for surface, deep for text and marks); type scale (named sizes, weights, line heights); spacing scale; shape and depth; per-component spec for tiers 1 and 2 (variants, sizes, states, which tokens), where tier 1 sizes replace today's `h-7/h-8/text-[13px]` overrides with named sizes; chart rules (series order, lightness spacing, area = series at 25% opacity, axis and label tokens, empty and one-point states, money axis uses pence and `formatPence`); dark mode; do and don't; how to apply the system to `src/index.css` later (swap values using `docs/design-tokens.css`).
- [ ] **Step 4:** Run `pnpm test`; expect PASS.
- [ ] **Step 5: Commit.**

---

### Canvas procedure (applies to Tasks 5–11)

Scratch root `<root>` = `/tmp/claude-0/s/974143862185/scratchpad/canvas`, files at `<root>/project/…`. Before Task 5, read `artifact-type/reference/format.md`, `craft.md` and `tables.md` via `describe_type` (slug `bcd2878f-a88d-4094-a616-8e39d8a5fd8a`). Send with `publish_files` (slug `324bb3b6-2654-4a64-a7b3-a1d6b01045e3`, `mode: "patch"`, `base_version` = the last result's version, one publish at a time). Write one artboard, send it, then the next. Every artboard links the uploaded tokens stylesheet (upload `docs/design-tokens.css` with `upload_asset`; use the returned `/_blob/…` URL). Each artboard is fluid, 1280 wide, shows light and dark panels side by side unless Task 5 finds a working toggle, and has a visible long-content and empty-state example where listed.

### Task 5: Canvas shell and Foundations

**Files:** Create `project/canvas.json`, `project/Main.dc.html` (Foundations).

- [ ] **Step 1:** Upload `docs/design-tokens.css`; note its URL.
- [ ] **Step 2:** Decide the light/dark approach from `format.md`: a state-driven toggle if the format supports events and state; otherwise paired panels. Record the choice in `docs/design-system.md` under Dark mode.
- [ ] **Step 3:** Write `canvas.json` (title "The Weekly Table: design system", seven boards in a row, 80px gaps) and `Main.dc.html`: colour ramps with hex and contrast labels, semantic roles, type scale in both fonts, spacing, radii, shadows.
- [ ] **Step 4:** Publish both. Expect the reply to give a new version.

### Task 6: Buttons and inputs

**Files:** Create `project/Inputs.dc.html`.

- [ ] Show the six button variants × sizes × states (default, hover, focus, disabled, loading), icon buttons, text input, textarea, select, checkbox (round, as in the app), radio, switch, segmented control, field with error and with help text, a £ money field. Real elements; focus rings visible. Publish.

### Task 7: Data display

**Files:** Create `project/Data.dc.html`.

- [ ] Show cards, badges (status pastel/deep pairs and job severity), chips, list rows (a job row and a recipe row, each also with a 120-character title), and a table (sortable header, row hover, selected row, zero-row empty state, horizontal scroll at narrow width). Follow `tables.md`. Publish.

### Task 8: Calendar and date picker

**Files:** Create `project/Calendar.dc.html`.

- [ ] Show a month calendar (Monday-first, today in pink, selected in blue, a day with several meals, a day with a 120-character meal name), a date-picker popover, and a week strip like the planner's week view. Dates shown as `YYYY-MM-DD` in field values. Publish.

### Task 9: Feedback and overlays

**Files:** Create `project/Feedback.dc.html`.

- [ ] Show dialog (and destructive confirm), toast (success, error, info), inline notice, empty states (week, recipes, jobs), skeleton loading, progress, tooltip, dropdown menu. Publish.

### Task 10: Charts

**Files:** Create `project/Charts.dc.html`.

- [ ] Hand-rolled inline SVG (or the decision from Task 1) for: bar (weekly spend), line (monthly spend; one-point example), donut (spend by category; total-0 example), sparkline, and estimate vs actual (jobs; a row with no estimate). Series use `--chart-1..5`, areas at 25% opacity, labelled axes, legend, a tooltip example, a summary table beneath each chart for accessibility. Money from pence, shown as £. Publish.

### Task 11: Pages re-skinned

**Files:** Create `project/Pages.dc.html`.

- [ ] Recreate the week plan, house jobs and recipe library at 390px and 1280px using only tokens and the components from Tasks 6–10. Publish.

---

### Task 12: Final check, handoff and push

- [ ] **Step 1:** Run the artifact-emulator check once over the canvas (per the Design type's instructions); fix real faults only, in one publish.
- [ ] **Step 2:** Confirm `canvas.json` lists all seven boards in `order` and the tokens stylesheet URL matches the current `docs/design-tokens.css` (re-upload and repoint if Task 3 output changed since).
- [ ] **Step 3:** Run `pnpm test` and `pnpm typecheck`; expect all PASS and clean.
- [ ] **Step 4:** Commit any leftovers; `git push -u origin claude/tender-cray-6z3y6x`.
- [ ] **Step 5:** Report to Tom: link to the canvas, what exists, what was decided, anything unverified from `docs/design-research.md`.
