/**
 * The design system's single source of truth.
 *
 * Ramps are the raw palette (pastels at 50–300, deep steps at 600–900). Themes map shadcn's
 * semantic token names onto ramp steps. Pastels are for surfaces, tints and chart fills; text,
 * primary buttons and chart lines use the deeper steps. test/design-tokens.test.ts holds every
 * contrast pair to WCAG AA in both themes, so a value here that fails a test is wrong, not the test.
 *
 * docs/design-tokens.css is generated from this file (scripts/build-design-css.ts). Don't edit it.
 */

export type ThemeName = "light" | "dark";
/** CSS custom property name (with the leading `--`) → hex colour. */
export type TokenMap = Record<string, string>;

export const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;
type Step = (typeof STEPS)[number];
type Ramp = Record<Step, string>;

export const ramps = {
  /** Baby blue is step 200. Step 600 is the interactive colour. */
  blue: {
    50: "#F3F9FF", 100: "#E3F1FF", 200: "#BFE0FF", 300: "#93C8F7", 400: "#5FA8E8", 500: "#3F8AD3",
    600: "#2F6FB5", 700: "#265A94", 800: "#1F4776", 900: "#1A3A5F", 950: "#10253F",
  },
  /** Baby pink is step 200. Used for highlights: today, favourites, soft emphasis. */
  pink: {
    50: "#FFF6F9", 100: "#FFE6EE", 200: "#FFCADB", 300: "#FFA3BF", 400: "#F57AA0", 500: "#E05484",
    600: "#C13A6B", 700: "#9F2D57", 800: "#7F2547", 900: "#66213D", 950: "#3F1126",
  },
  /** Cool, slightly violet greys; text is an ink-indigo, never pure black. */
  neutral: {
    50: "#F7F8FC", 100: "#EFF0F8", 200: "#E2E3F0", 300: "#C3C4DA", 400: "#8C8CA6", 500: "#6F7090",
    600: "#5E5E7B", 700: "#474764", 800: "#33334F", 900: "#24243C", 950: "#17172A",
  },
  success: {
    50: "#F2FBF6", 100: "#DDF5E8", 200: "#BDEBD3", 300: "#8FDBB3", 400: "#5CC58F", 500: "#34A870",
    600: "#258A59", 700: "#1D6E48", 800: "#195839", 900: "#154830", 950: "#0B2A1C",
  },
  warning: {
    50: "#FFF9EE", 100: "#FFEFD2", 200: "#FFDFA6", 300: "#FFC96E", 400: "#F5AB3A", 500: "#DC8D17",
    600: "#B87010", 700: "#8E560F", 800: "#6F4311", 900: "#5B3811", 950: "#321E07",
  },
  danger: {
    50: "#FFF5F2", 100: "#FFE3DC", 200: "#FFC8BA", 300: "#FFA18C", 400: "#F87A5E", 500: "#E2553A",
    600: "#C23E25", 700: "#9E3220", 800: "#7F2B1E", 900: "#67271D", 950: "#3A110B",
  },
} satisfies Record<string, Ramp>;

const { blue, pink, neutral, success, warning, danger } = ramps;

export const themes: Record<ThemeName, TokenMap> = {
  light: {
    "--background": neutral[50],
    "--foreground": neutral[900],
    "--card": "#FFFFFF",
    "--card-foreground": neutral[900],
    "--popover": "#FFFFFF",
    "--popover-foreground": neutral[900],
    "--primary": blue[600],
    "--primary-foreground": "#FFFFFF",
    "--secondary": blue[200],
    "--secondary-foreground": blue[900],
    "--muted": neutral[100],
    "--muted-foreground": neutral[600],
    "--accent": pink[200],
    "--accent-foreground": pink[900],
    "--warm": warning[700], // 600 is only 3.9:1 on the card; --warm is used as text
    "--destructive": danger[700], // 600 fails 4.5:1 on its own pastel (4.3); 700 passes
    "--destructive-foreground": "#FFFFFF",
    "--destructive-soft": danger[100],
    "--success": success[700],
    "--success-soft": success[100],
    "--warning": warning[700],
    "--warning-soft": warning[100],
    "--info": blue[700],
    "--info-soft": blue[100],
    "--border": neutral[200],
    "--input": neutral[400],
    "--ring": blue[600],
    // Chart series: five hues kept ≥ 8 apart in lightness (L*) so they separate without colour vision.
    "--chart-1": "#2765A4",
    "--chart-2": "#D24172",
    "--chart-3": "#193B69",
    "--chart-4": "#409C8D",
    "--chart-5": "#7D336A",
  },
  dark: {
    "--background": "#15162B",
    "--foreground": "#ECECF7",
    "--card": "#1D1E38",
    "--card-foreground": "#ECECF7",
    "--popover": "#1D1E38",
    "--popover-foreground": "#ECECF7",
    "--primary": "#8EC5FF",
    "--primary-foreground": blue[950],
    "--secondary": "#2A3A5E",
    "--secondary-foreground": "#DCEBFF",
    "--muted": "#25264A",
    "--muted-foreground": "#A9AACB",
    "--accent": "#4A2340",
    "--accent-foreground": "#FFD6E5",
    "--warm": "#FFC878",
    "--destructive": "#FF9C85",
    "--destructive-foreground": danger[950], // white on this light coral would be 2:1
    "--destructive-soft": "#4A2119",
    "--success": "#7FD8A6",
    "--success-soft": "#1F3A2E",
    "--warning": "#FFC878",
    "--warning-soft": "#3F2E12",
    "--info": "#8EC5FF",
    "--info-soft": "#1F3354",
    "--border": "#2F3052",
    "--input": "#7479A0",
    "--ring": "#8EC5FF",
    "--chart-1": "#257AC5",
    "--chart-2": "#DB668D",
    "--chart-3": "#5AAAE4",
    "--chart-4": "#A9DCCF",
    "--chart-5": "#D6ABE5",
  },
};

/** `--radius` is the control radius (12px). Cards sit one step up (`--radius-xl`, 16px); badges are pills. */
export const radii = { control: "0.75rem", card: "1rem", pill: "9999px" } as const;

export const fontStacks = {
  sans: '"Nunito Variable", ui-sans-serif, system-ui, sans-serif',
  heading: '"Fredoka Variable", ui-rounded, ui-sans-serif, system-ui, sans-serif',
} as const;

/** Soft shadows tinted with the primary blue instead of black. */
export const shadows = {
  sm: "0 1px 2px 0 rgb(47 111 181 / 0.08)",
  md: "0 4px 12px -2px rgb(47 111 181 / 0.12)",
  lg: "0 12px 28px -6px rgb(47 111 181 / 0.18)",
} as const;

/**
 * Motion. `icon` is the length of a whole icon gesture (the hammer's two taps); the rest are for things that
 * appear, move or change state. `soft` settles without overshoot; `spring` overshoots a little and is for small
 * things only (ticks, icons, badges). Written to `:root`, not `@theme`, so plain CSS can read them.
 */
export const motion = {
  "duration-fast": "120ms",
  "duration-base": "200ms",
  "duration-slow": "320ms",
  "duration-icon": "600ms",
  "ease-soft": "cubic-bezier(0.22, 1, 0.36, 1)",
  "ease-spring": "cubic-bezier(0.34, 1.56, 0.64, 1)",
} as const;
