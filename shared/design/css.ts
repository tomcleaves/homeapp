// Type-only import: erased at runtime, so scripts/build-design-css.ts can run this file under plain Node.
import type { fontStacks as FontStacks, motion as Motion, radii as Radii, shadows as Shadows, themes as Themes } from "./tokens";

/** Everything tokensToCss reads. Pass the real exports from ./tokens (the script and tests do). */
export interface DesignTokens {
  themes: typeof Themes;
  radii: typeof Radii;
  fontStacks: typeof FontStacks;
  shadows: typeof Shadows;
  motion: typeof Motion;
}

const HEADER =
  "/* Generated from shared/design/tokens.ts by `pnpm design:build`. Do not edit by hand. */";

const lines = (entries: [string, string][], indent = "  ") =>
  entries.map(([name, value]) => `${indent}${name}: ${value};`).join("\n");

/**
 * Renders the design tokens in the same shape as src/index.css: `:root` (light), `.dark`,
 * `@theme inline` (tailwind names pointing at the variables) and `@theme` (literal shadows).
 */
export function tokensToCss({ themes, radii, fontStacks, shadows, motion }: DesignTokens): string {
  const light = Object.entries(themes.light);
  const dark = Object.entries(themes.dark);

  const motionVars = Object.entries(motion).map(([k, v]): [string, string] => [`--motion-${k}`, v]);

  const themeInline: [string, string][] = [
    ["--font-sans", fontStacks.sans],
    ["--font-heading", fontStacks.heading],
    // Existing headings use `font-serif`; this keeps them on the new heading font without a code change.
    ["--font-serif", "var(--font-heading)"],
    ["--radius-sm", "calc(var(--radius) - 4px)"],
    ["--radius-md", "calc(var(--radius) - 2px)"],
    ["--radius-lg", "var(--radius)"],
    ["--radius-xl", "calc(var(--radius) + 4px)"],
    ["--radius-card", radii.card],
    ["--radius-pill", radii.pill],
    // Tailwind's `ease-soft` and `ease-spring`. Durations have no theme namespace: `duration-(--motion-duration-base)`.
    ["--ease-soft", "var(--motion-ease-soft)"],
    ["--ease-spring", "var(--motion-ease-spring)"],
    ...light.map(([name]): [string, string] => [`--color-${name.slice(2)}`, `var(${name})`]),
  ];

  return [
    HEADER,
    "",
    `:root {\n${lines([["--radius", radii.control], ...light, ...motionVars])}\n}`,
    "",
    `.dark {\n${lines(dark)}\n}`,
    "",
    `@theme inline {\n${lines(themeInline)}\n}`,
    "",
    `@theme {\n${lines(Object.entries(shadows).map(([k, v]): [string, string] => [`--shadow-${k}`, v]))}\n}`,
    "",
  ].join("\n");
}
