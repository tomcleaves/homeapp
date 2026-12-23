# Design system research notes

Researched 2026-12-23 for the Weekly Table design system. Every web claim ends with its source; things I could not confirm are in "Not verified". The two font findings were checked directly against the font files, not the web.

## Findings

**Token naming (shadcn).** shadcn themes with semantic CSS variables in pairs: a base variable for a surface (`--primary`) and a `-foreground` variable for text on it (`--primary-foreground`), used as `bg-primary text-primary-foreground`. Names describe purpose, not colour. With Tailwind v4 the variables are mapped in CSS with `@theme`. Current docs write colours as OKLCH; older docs used bare HSL channels. Sources: [shadcn theming](https://ui.shadcn.com/docs/theming), [Vercel Academy: globals.css](https://vercel.com/academy/shadcn-ui/exploring-globals-css), [Chatbot SDK theming notes](https://chatbot.ai-sdk.dev/docs/customization/theming).

**Charts (shadcn).** The shadcn chart component is a thin layer over Recharts: you write ordinary Recharts charts inside `ChartContainer` and add pieces such as `ChartTooltip` as needed. Series colours come from `--chart-1` to `--chart-5`, with separate light and dark values, referenced as `var(--chart-1)` in a chart config. With Recharts v3 write `var(--chart-1)`, not `hsl(var(--chart-1))`. A `ChartContainer` needs a height, `min-h-*` or `aspect-*` to measure on first render. Registry entries pin different Recharts versions, so check the installed one. Sources: [shadcn chart docs](https://ui.shadcn.com/docs/components/chart), [shadcn new-york chart registry entry](https://ui.shadcn.com/r/styles/new-york/chart.json), [freeCodeCamp guide](https://freecodecamp.org/news/how-to-add-shadcn-ui-charts-to-nextjs).

**Colour scale roles (Radix Colors).** A 12-step scale maps to jobs: steps 1–2 app and subtle backgrounds, 3–5 component backgrounds (normal, hover, active), 6–8 borders and focus rings, 9–10 solid fills (white text on them), 11–12 low- and high-contrast text. The system's ramps follow the same idea: pastels for surfaces, deep steps for text, buttons and marks. Source: [Radix: understanding the scale](https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale).

**Contrast rules.** WCAG 1.4.11 requires 3:1 against the background for user-interface components and graphical objects; evaluate with the specified colours, not the anti-aliased rendering. Text needs 4.5:1 (1.4.3). Sources: [WCAG 2.2 Understanding 1.4.11](https://w3.org/WAI/WCAG22/Understanding/non-text-contrast), [Understanding 1.4.3](https://w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).

**Categorical chart colours.** Guidance converges on: vary lightness so colours stay distinguishable for colour-blind viewers (if the chart is readable in greyscale, it is readable by colour-blind people); blue vs orange/red separates well, while green against orange/red or against a blue of the same lightness does not; keep categories to about seven at most; don't rely on colour alone (direct labels, patterns, dashes); meaningful graphics still need 3:1 (1.4.11). Sources: [data.europa.eu guide](https://data.europa.eu/apps/data-visualisation-guide/accessible-colour-palettes), [Datawrapper](https://www.datawrapper.de/blog/colorblindness-part2), [Carbon on chart palettes](https://medium.com/carbondesign/color-palettes-and-accessibility-features-for-data-visualization-7869f4874fca).

**Fonts (checked on the files).**
- `@fontsource-variable/fredoka` and `@fontsource-variable/nunito` both exist on npm (both 5.3.1 today, checked with `pnpm view`).
- Nunito has **no `tnum` feature**: its latin variable font's GSUB features are `calt ccmp dnom frac liga locl numr` (read with fontTools). But all ten digits already have the same advance width (600 of 1000 units), so its figures are tabular by default and money columns align without `font-variant-numeric`. `tabular-nums` is harmless but does nothing for Nunito. A web search could not confirm this either way, hence the direct check.
- Fredoka is used for headings only, so digit alignment does not matter for it.
- Recharts' current npm version is 3.11.3 (`pnpm view recharts version`).

## How the system uses these

- Token names stay the shadcn pair convention, so adoption is a value swap. Existing names are never renamed.
- Surfaces use baby pink and baby blue (ramp steps 100–200); text, primary buttons and chart lines use the deeper steps (600–800).
- Chart series are tested for 3:1 against the card and for lightness spread (ΔL\* ≥ 8 between every pair); pink and blue differ in lightness, not just hue.
- Status colours come as a pastel/deep pair so a badge is never pastel-on-pastel text.

## Decisions

**(a) Charts:** use the shadcn chart component (Recharts) as the production approach. You asked for shadcn-style components Claude can build from, and its `--chart-1..5` token convention matches this system. The canvas shows each chart as static SVG drawn to match what Recharts would render. Bundle cost of Recharts is not measured; measure it with `pnpm build` the first time a chart ships.

**(b) Fonts:** both packages exist. Nunito's figures are tabular by default (see below), so money columns align without extra CSS.

## Not verified

- Recharts' bundle-size effect on this app.
- Whether Recharts (any version) renders pastel area fills at 25% opacity exactly as the static SVG does; check when first built.
- OKLCH vs hex: current shadcn docs use OKLCH, this app uses hex; the system keeps hex to match `src/index.css` and the contrast tests. Not tested whether mixing matters in Tailwind v4 (it should not, both are CSS colours).
