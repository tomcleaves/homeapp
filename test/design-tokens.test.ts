import { describe, expect, it } from "vitest";
import { contrastRatio, cvdDistance, lightness } from "@shared/design/contrast";
import { ramps, themes, type ThemeName } from "@shared/design/tokens";

const THEMES: ThemeName[] = ["light", "dark"];

/** Every colour name src/index.css defines today: the system must keep all of them. */
const EXISTING = [
  "background", "foreground", "card", "card-foreground", "popover", "popover-foreground",
  "primary", "primary-foreground", "secondary", "secondary-foreground", "muted", "muted-foreground",
  "accent", "accent-foreground", "warm", "destructive", "border", "input", "ring",
];

/** Status colours: a deep step for text and marks, a pastel `-soft` step for fills. Danger is --destructive. */
const STATUS: Record<string, [string, string]> = {
  success: ["--success", "--success-soft"],
  warning: ["--warning", "--warning-soft"],
  danger: ["--destructive", "--destructive-soft"],
  info: ["--info", "--info-soft"],
};

describe.each(THEMES)("%s theme", (theme) => {
  const t = themes[theme];
  const c = (name: string) => {
    const v = t[name];
    expect(v, `${theme} is missing ${name}`).toBeDefined();
    return v!;
  };

  it("keeps every colour the app already uses", () => {
    for (const name of EXISTING) expect(t[`--${name}`], `missing --${name}`).toBeDefined();
  });

  it("text pairs meet 4.5:1", () => {
    const pairs: [string, string][] = [
      ["--foreground", "--background"],
      ["--card-foreground", "--card"],
      ["--popover-foreground", "--popover"],
      ["--primary-foreground", "--primary"],
      ["--secondary-foreground", "--secondary"],
      ["--accent-foreground", "--accent"],
      ["--muted-foreground", "--background"],
      ["--muted-foreground", "--card"],
      ["--muted-foreground", "--muted"],
      ["--destructive-foreground", "--destructive"],
    ];
    for (const [fg, bg] of pairs) {
      expect(contrastRatio(c(fg), c(bg)), `${fg} on ${bg}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("status colours read on their pastel fill and on the page", () => {
    for (const [deep, soft] of Object.values(STATUS)) {
      expect(contrastRatio(c(deep), c(soft)), `${deep} on ${soft}`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(c(deep), c("--background")), `${deep} on background`).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(c(deep), c("--card")), `${deep} on card`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("--warm (used as text for due-soon dates) reads on the page and the card", () => {
    expect(contrastRatio(c("--warm"), c("--background"))).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(c("--warm"), c("--card"))).toBeGreaterThanOrEqual(4.5);
  });

  it("the focus ring is visible on every surface", () => {
    for (const surface of ["--background", "--card", "--secondary", "--accent"]) {
      expect(contrastRatio(c("--ring"), c(surface)), `ring on ${surface}`).toBeGreaterThanOrEqual(3);
    }
  });

  it("field outlines are visible against the card (WCAG 1.4.11)", () => {
    expect(contrastRatio(c("--input"), c("--card"))).toBeGreaterThanOrEqual(3);
  });

  it("chart series are visible on the card", () => {
    for (let i = 1; i <= 5; i++) {
      expect(contrastRatio(c(`--chart-${i}`), c("--card")), `--chart-${i}`).toBeGreaterThanOrEqual(3);
    }
  });

  it("neighbouring chart series stay apart for protanopia and deuteranopia (distance >= 8)", () => {
    for (let i = 1; i < 5; i++) {
      for (const kind of ["protan", "deutan"] as const) {
        expect(cvdDistance(c(`--chart-${i}`), c(`--chart-${i + 1}`), kind), `--chart-${i} vs --chart-${i + 1} (${kind})`).toBeGreaterThanOrEqual(8);
      }
    }
  });

  it("chart series differ in lightness, not only hue", () => {
    const L = [1, 2, 3, 4, 5].map((i) => lightness(c(`--chart-${i}`)));
    for (let a = 0; a < L.length; a++) {
      for (let b = a + 1; b < L.length; b++) {
        expect(Math.abs(L[a]! - L[b]!), `--chart-${a + 1} vs --chart-${b + 1}`).toBeGreaterThanOrEqual(8);
      }
    }
  });
});

describe("signature colours", () => {
  it("baby blue and baby pink sit at step 200 of their ramps", () => {
    expect(ramps.blue[200].toLowerCase()).toBe("#bfe0ff");
    expect(ramps.pink[200].toLowerCase()).toBe("#ffcadb");
  });

  it("every ramp has all eleven steps", () => {
    for (const [name, ramp] of Object.entries(ramps)) {
      expect(Object.keys(ramp).map(Number), name).toEqual([50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]);
    }
  });
});
