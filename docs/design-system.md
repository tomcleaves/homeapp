# The Weekly Table: design system

Soft, friendly and a little playful: baby pink and baby blue surfaces, rounded type, large corners, tinted shadows. This is the spec to build new UI from. The values live in `shared/design/tokens.ts`; `docs/design-tokens.css` is generated from it (`pnpm design:build`). Never type a hex value or a one-off pixel size in a component: use a token or a size from this page. Motion styles are in `docs/design-motion.css`. Reasons and sources: `docs/design-research.md`. The visual reference is the "The Weekly Table: design system" canvas.

Token names are shadcn's, so shadcn components pick the system up unchanged. The tests (`test/design-tokens.test.ts`) hold every colour pair named here to WCAG AA in both themes.

## Colour

Pastels are for surfaces, tints and chart fills. Text, primary buttons and chart lines use the deeper steps of the same hues. Never put text in a pastel colour.

| Role | Token | Use |
|---|---|---|
| Page | `--background` | The app background |
| Surface | `--card`, `--popover` | Cards, panels, menus, dialogs |
| Text | `--foreground`, `--card-foreground`, `--popover-foreground` | Ink-indigo, never black |
| Quiet text | `--muted-foreground` | Meta, captions, placeholders on `--background`, `--card` and `--muted` |
| Quiet fill | `--muted` | Table header, skeleton, disabled areas |
| Interactive | `--primary` / `--primary-foreground` | Main buttons, links, selected checkbox, active nav |
| Baby blue | `--secondary` / `--secondary-foreground` | Secondary buttons, selected rows, hover fills |
| Baby pink | `--accent` / `--accent-foreground` | Today, favourites, soft emphasis, prompts |
| Lines | `--border` | Card edges, dividers (decorative) |
| Field outline | `--input` | Input, select, textarea and checkbox outlines (3:1 against the card) |
| Focus | `--ring` | The focus indicator |
| Warm | `--warm` | Due-soon text and medium severity |
| Danger | `--destructive`, `--destructive-foreground`, `--destructive-soft` | Errors, delete, high severity; `--destructive-foreground` is the text on a solid destructive button |
| Success | `--success`, `--success-soft` | Done, saved, bought |
| Warning | `--warning`, `--warning-soft` | Needs attention |
| Info | `--info`, `--info-soft` | Neutral notices |
| Charts | `--chart-1` to `--chart-5` | Series, in order |

Status colours come in pairs: a pastel `-soft` fill with the deep colour as text on top (a "danger" badge is `bg-destructive-soft text-destructive`). The deep colour also works as text on `--background` and `--card`.

Colours are reachable in Tailwind as `bg-primary`, `text-muted-foreground`, `bg-success-soft`, and so on. The full ramps (50 to 950 for blue, pink, neutral, success, warning, danger) are in `shared/design/tokens.ts` for documentation and tests; components use the semantic tokens, not ramp steps.

## Type

Two fonts, both rounded and free, self-hosted with `@fontsource-variable/fredoka` and `@fontsource-variable/nunito`.

- **Fredoka** (`font-heading`, also reachable as `font-serif` so existing headings carry over): page titles, section headings, big numbers.
- **Nunito** (`font-sans`, the default): everything else. Its digits are all the same width, so money and dates line up in columns with no extra CSS.

| Role | Classes |
|---|---|
| Page title | `font-heading text-3xl sm:text-4xl font-semibold tracking-tight text-balance` |
| Section heading | `font-heading text-lg font-semibold` |
| Item title | `text-base font-semibold leading-snug text-pretty` |
| Body | `text-sm leading-relaxed` |
| Caption, meta | `text-xs text-muted-foreground` |
| Field label | `text-xs font-semibold text-muted-foreground` |
| Money | `text-sm font-semibold` (whole pence in, `formatPence` out) |

Use only these sizes. Do not write `text-[13px]`-style values.

## Shape and depth

- Controls (inputs, selects, textareas): `rounded-lg` (12px, from `--radius`).
- Cards and panels: `rounded-card` (16px, `--radius-card`).
- Buttons, badges, segmented controls, calendar days: `rounded-pill` (`--radius-pill`).
- Shadows are tinted blue, not black: `shadow-sm` for cards, `shadow-md` for hovered cards and popovers, `shadow-lg` for dialogs. Borders stay on cards as well, as a hairline in `--border`.
- Spacing is Tailwind's 4px scale. Page gutter `px-4 sm:px-5`; gap between cards `gap-3`; padding inside a card `p-4` (`p-5` on desktop); gap between a label and its field `gap-1.5`.

## Components

States for everything interactive: hover (a step softer or deeper, never a different hue), **focus**, active, disabled (`opacity-50`, no pointer events), and where it applies loading and error.

**Focus.** Focus is shown with an opaque 2px outline in `--ring`, offset 2px (`focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring`). Fields use `focus-visible:border-ring` plus a soft halo (`ring-[3px] ring-ring/25`). Do not use `ring-ring/50` as the only indicator: halving the opacity drops it below 3:1.

**Touch targets** are at least 44px (`h-11`) wherever a finger is the main input.

### Tier 1: used in the app today

| Component | Spec |
|---|---|
| **Button** | Pill. Variants: `default` (`bg-primary text-primary-foreground`), `secondary` (`bg-secondary text-secondary-foreground`), `outline` (`bg-card border-input`), `ghost` (hover `bg-secondary`), `destructive` (`bg-destructive text-destructive-foreground`), `link`. Sizes: `sm` `h-9 px-4`, `default` `h-11 px-6`, `lg` `h-12 px-8`; icon buttons `size-9`, `size-11`. These replace the `h-7` and `h-8` overrides. Icons `size-4`, `gap-2`. |
| **Input, Textarea** | `rounded-lg`, `border border-input bg-card`, `h-11 px-3.5` (textarea `min-h-20 p-3.5`), `text-sm`, placeholder `text-muted-foreground`. Error: `border-destructive` plus a `text-xs text-destructive` message below. A money field has a `£` prefix inside; the value is typed in pounds and stored in pence. |
| **Select** (native) | Same box as Input, with a chevron icon on the right. |
| **Checkbox** | `size-6 rounded-full border border-input`; checked: `bg-primary` with a white tick. Label to its right, whole row clickable. |
| **Badge** | Pill, `px-2.5 py-0.5 text-xs font-semibold`. Status badges use the soft/deep pairs: High `bg-destructive-soft text-destructive`, Medium `bg-warning-soft text-warning`, Low `bg-muted text-muted-foreground`, Done `bg-success-soft text-success`, Info `bg-info-soft text-info`. |
| **Chip** | Icon plus text, `text-xs text-muted-foreground`, no fill. For meta such as room, who does it, due date. Overdue uses `text-destructive font-semibold`; due soon `text-warm font-semibold`. |
| **Card** | `rounded-card border bg-card shadow-sm p-4`. Clickable cards gain `hover:shadow-md`. "Today" uses `bg-accent text-accent-foreground` on the day's label chip, not a coloured left border. |
| **Segmented control** | Pill container `bg-muted p-1`; selected option `bg-card shadow-sm` (or its status tone), others `text-muted-foreground`. Options `h-9 px-3 text-xs font-semibold`. Radio-group semantics. |
| **Nav (tabs)** | Pill container; active page `bg-primary text-primary-foreground`, others `text-muted-foreground hover:bg-secondary`. |
| **Notice** | `rounded-card` with a soft fill and deep text from the status pair, an icon on the left. |

### Tier 2: needed soon

| Component | Spec |
|---|---|
| **Table** | `rounded-card border bg-card` wrapper that scrolls horizontally on narrow screens. Header row `bg-muted text-xs font-semibold text-muted-foreground`, sortable headers show an arrow and are real buttons. Rows `h-12`, `border-t`, hover `bg-muted/50`, selected `bg-secondary`. Money and number columns right-aligned. Zero rows shows an empty state inside the table, not a blank body. |
| **Calendar** | Month grid, Monday first, `YYYY-MM-DD` values. Day cells `size-11 rounded-pill` (44px, the touch minimum); today `bg-accent text-accent-foreground`; selected `bg-primary text-primary-foreground` (selected wins on a day that is both); days with items get a small dot; outside-month days `text-muted-foreground`. Header has previous and next buttons. The large month view's cell (`min-h-28`) shows up to three one-line items with a kind letter in front (L lunch, D dinner, J job), then "+N more"; a long name truncates with an ellipsis and its full text is in the selected-day list. The week strip is seven `min-h-16` day buttons. Date picker = Input (typed `YYYY-MM-DD`, an invalid date says "Dates are written year-month-day") plus a button that opens a Popover (`shadow-md`) holding the Calendar; picking a day closes it and returns focus to the button. |
| **Dialog** | `rounded-card bg-popover shadow-lg`, max width `sm:max-w-md`, backdrop `bg-foreground/30`. Title in Section heading style. Footer buttons right-aligned, primary last. Destructive confirmations name the thing being deleted and use the `destructive` button. |
| **Toast** | `rounded-card bg-popover border shadow-md`, status icon, one line plus an optional action. Success and error variants use the status pairs. Auto-dismiss after 5 seconds; errors stay until dismissed. |
| **Empty state** | Centered inside the area it empties: a soft round icon tile (`bg-accent` or `bg-secondary`), a Section heading, one line of help, and the primary action. |
| **Skeleton** | `bg-muted rounded-lg animate-pulse`, same size as the content it stands in for. |
| **Tooltip, Dropdown menu** | `rounded-lg bg-popover border shadow-md`; items `h-9 px-3 rounded-md`, hover `bg-accent`. |

### Tier 3: generic SaaS parts

Command palette, wizards, avatars and organisation switchers are not part of this system. Add them when a feature needs them, from the same tokens.

## Charts

Charts use the shadcn chart component (Recharts) with `--chart-1` to `--chart-5` as `var(--chart-1)` in the chart config (Recharts v3: never `hsl(var(--chart-1))`). `ChartContainer` needs a height, `min-h-*` or `aspect-*`. The canvas draws each chart as static SVG to the same spec.

- **Series order.** Use `--chart-1` first, then 2, 3 and so on. The five colours are 3:1 against the card, at least 8 apart in lightness, and neighbouring series are at least 8 apart under simulated protanopia and deuteranopia (`cvdDistance` in `shared/design/contrast.ts`, tested in both themes). That is why dark mode runs blue, pink, sky, mint, lilac: lilac next to sky blue measured 4.5 for protanopia. Never exceed five series; group the rest as "Other".
- **Marks.** Lines 2px, round caps and joins, with a 4px dot on each point. Bars have `rx` 6 at the top, are at most 24px thick, and sit 4px apart when they touch. Areas are the series colour at 25% opacity under the line.
- **Not colour alone.** With three or more series, add a dash pattern to the lines or direct labels at line ends. Legends sit top-left, inline.
- **Axes and grid.** Axis labels `text-xs`, `--muted-foreground`. Horizontal gridlines only, `--border`, dashed `3 3`. No axis line on the value axis.
- **Tooltip.** Popover style (above), a coloured square per series, values right-aligned.
- **Money.** Chart data stays in whole pence. Format ticks and tooltips with `formatPence` from `shared/money.ts`, never by dividing by 100 in the chart. A value on its own reads "£12" or "£12.50"; values stacked in a column (a legend, a table) keep two decimals so they line up.
- **Dates.** X values are `YYYY-MM-DD` strings; format them for display (short day or month names), never plot raw strings as labels.
- **Keyboard.** Put `accessibilityLayer` on every Recharts chart; the shadcn docs describe it as adding keyboard access and screen-reader support.
- **Accessibility.** Every chart has a text alternative: a "View as table" toggle, or a visually hidden table under the chart with the same numbers.
- **Empty and odd data.** No data: an empty state with a line saying what will appear and when. One point: draw the dot and its label, no line or area. A donut with a zero total: draw one `--muted` ring with "Nothing yet" in the centre, never divide by the total. Estimate vs actual with no estimate: show the actual bar alone and the text "No estimate".
- **Donut.** Slices separated by a 2px gap in the card colour, the total in the centre in Fredoka.

## Motion

Motion says one of three things: "you can press this", "that worked", or "this came from there". If it says none of them, leave it out. The look is soft with a little bounce, to match the rounded shapes. The styles are in `docs/design-motion.css` and the icon drawings in `shared/design/icons.ts`; the "Motion" board on the canvas plays every one.

**Rules**

- **Once, then still.** Every motion plays once and ends where it started, or in its new state. Nothing loops except the loading spinner and skeleton.
- **Never in the way.** The action happens at once and the motion plays over it. Don't delay a save, a page change or a click handler for an animation.
- **One thing at a time.** Icons move inside controls (page tabs, buttons), because hovering is an offer to press. Icons in chips and lists of meta stay still: a list of twenty jobs must not twitch as the mouse crosses it.
- **Hover is a bonus.** A phone has no hover, so the same icon motion plays on tap, and also on keyboard focus. Never put information in a motion alone.
- **Cheap to draw.** Animate `transform`, `opacity` and stroke drawing. The two exceptions are expanding a section and the strike-through, which happen one at a time.
- **Reduced motion.** When the device asks for less motion, everything lands in its final state at once. The stylesheet does this; don't write a component that depends on an animation finishing.
- **Charts don't animate in.** Someone opening a chart wants the number, not to wait for it.

| Token | Value | Use |
|---|---|---|
| `--motion-duration-fast` | 120ms | Press, tooltips, anything leaving |
| `--motion-duration-base` | 200ms | Colour changes, menus, fades |
| `--motion-duration-slow` | 320ms | Dialogs, toasts, sliding, expanding |
| `--motion-duration-icon` | 600ms | A whole icon gesture; the longest anything runs |
| `--motion-ease-soft` | settles gently | The default |
| `--motion-ease-spring` | overshoots a little | Small things only: ticks, `plus`, `x` |

In Tailwind: `ease-soft`, `ease-spring`, `duration-(--motion-duration-base)`.

**Icons.** Give the control `data-motion` and the icon its `ani-` class; `attachMotion` in `src/lib/motion.ts`, called once on the app's root, does the rest.

| Where | Icons |
|---|---|
| Pages | `hammer` lifts and taps twice; `calendar-days` fills in day by day; `book-open` opens from the spine |
| Actions | `plus` and `x` make a quarter turn; `check` draws itself; `pencil` scribbles; `trash` lifts its lid; `search` looks around; `external-link` and `log-out` send their arrow out; `link` clicks together |
| Direction | `chevron-left`, `chevron-right` and `corner-down-right` nudge the way they point |
| Jobs | `wrench` tightens; `package` lands; `repeat` goes round; `map-pin` hops |
| Feedback, data | `star` pops; `alert-triangle` shakes; `bar-chart` grows its bars |

**Components**

| Class | Component | Motion |
|---|---|---|
| `mo-press` | Button, tab, chip you can press | Shrinks to 96% while held |
| `mo-lift` | Clickable card | Rises 2px with `shadow-md`; mouse only |
| `mo-slide` | Nav tabs, segmented control | The selected pill slides to the new option. Options are equal width |
| `mo-expand`, `mo-turn` | Job details, "Coming up" | Opens to its own height while the chevron turns over |
| `mo-strike` | Finished job or bought part | A line draws through the title. Put it on an inline `<span>` so it follows wrapped lines |
| `mo-fade` | Dialog backdrop | Fades |
| `mo-dialog` | Dialog | Rises and grows from 96% |
| `mo-menu` | Menu, popover, date picker | Grows from the corner nearest its button |
| `mo-toast` | Toast | Rises into place |
| `mo-row` | A job, part or recipe just added or removed | Rises in, fades out. Not for the first load of a list |
| `mo-error` | A field that was rejected | Shakes once; the message below still says why |

The overlay classes read `data-state="open"` and `data-state="closed"`, which Radix sets. The checkbox tick springs in when ticked and has no motion on page load.

## Dark mode

Dark mode follows the system setting through a `.dark` class (already wired in `src/main.tsx`). The same token names get dusky navy surfaces with pastel text and brighter chart colours, so nothing in a component changes. Do not add `dark:` colour overrides to components; if a colour needs to differ, change the token. Both themes are covered by the same contrast tests.

On the design canvas, each board follows the system theme and has a switch button that sets a `.dark` class on the board's `.wt` wrapper. `.wt.dark` also sets `color-scheme: dark` so native parts (scrollbars, date pickers) match; a test guards that. One viewer quirk, measured in the emulator rather than assumed: the canvas treats Escape inside any board as "leave full-window view" and a page cannot stop it, so the dialogs, menus and popovers on the boards close on Escape and also step the viewer out. The boards keep Cancel and close buttons for that reason.

## Do and don't

- Do use semantic tokens (`bg-card`, `text-muted-foreground`). Don't use ramp steps or hex values in components.
- Do use the sizes in Type and Components. Don't invent `text-[15px]` or `h-7`.
- Do pair pastel fills with deep text. Don't set text in baby pink or baby blue.
- Do keep money as whole pence and dates as `YYYY-MM-DD` right up to the display edge.
- Do give every icon-only button an `aria-label`, and keep real `<button>`, `<a>`, `<label>` elements.
- Don't use colour as the only signal (add an icon, text, a dash pattern).
- Don't show an empty box: every list, table and chart has an empty state.
- Do keep motion to one short gesture that means something. Don't loop it, and don't animate icons in lists.
- Do let long titles wrap or truncate with an ellipsis (`line-clamp-2`), never overflow their card.

## Applying this to the app

This is a separate step from building new UI. To adopt the system in `src/index.css`: replace its `:root`, `.dark` and `@theme inline` blocks with the ones in `docs/design-tokens.css` (keep the `@import` lines and the `@layer base` block); install `@fontsource-variable/fredoka` and `@fontsource-variable/nunito` and replace the Fraunces and Work Sans imports; import `docs/design-motion.css` after the tokens and call `attachMotion` once in `src/main.tsx`; then update the components in Tier 1 to the specs above. Run `pnpm test` and `pnpm typecheck` after.
