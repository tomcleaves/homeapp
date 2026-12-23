import { describe, expect, it } from "vitest";
import components from "../docs/canvas/components.css?raw";
import tokensCss from "../docs/design-tokens.css?raw";
import { shadows } from "@shared/design/tokens";

const declaredIn = (css: string) => new Set([...css.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]!));
// Tailwind's @theme blocks are invisible to plain CSS: a browser drops the whole at-rule, so what they declare is not a custom property there.
const themeBlocks = (css: string) => [...css.matchAll(/@theme[^{]*\{([^}]*)\}/g)].map((m) => m[1]!);
const outsideTheme = (css: string) => css.replace(/@theme[^{]*\{[^}]*\}/g, "");

describe("docs/canvas/components.css (the canvas's shared component classes)", () => {
  it("uses tokens only: no hex colours", () => {
    expect(components.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []).toEqual([]);
  });

  it("only reads custom properties that exist in the tokens or in itself", () => {
    const known = new Set([...declaredIn(outsideTheme(tokensCss)), ...declaredIn(components)]);
    const used = [...new Set([...components.matchAll(/var\((--[a-z0-9-]+)/g)].map((m) => m[1]!))];
    expect(used.length).toBeGreaterThan(15);
    expect(used.filter((name) => !known.has(name))).toEqual([]);
  });

  it("carries the same radii as the tokens' @theme block, which a browser cannot see", () => {
    const radii = themeBlocks(tokensCss).flatMap((block) => [...block.matchAll(/(--radius-[a-z]+):\s*([^;]+);/g)].map((m) => [m[1]!, m[2]!.trim()] as const));
    expect(radii.length).toBeGreaterThanOrEqual(6);
    for (const [name, value] of radii) expect(components).toContain(`${name}: ${value};`);
  });

  it("tells the browser which theme an artboard is in, so native scrollbars and form controls follow it", () => {
    expect(components).toMatch(/\.wt\s*\{[^}]*color-scheme:\s*light/);
    expect(components).toMatch(/\.wt\.dark\s*\{[^}]*color-scheme:\s*dark/);
  });

  it("lets the hidden attribute win over component display rules, which the toast action and icons rely on", () => {
    expect(components).toMatch(/\.wt \[hidden\]\s*\{[^}]*display:\s*none\s*!important/);
  });

  it("shows a tooltip for keyboard focus as well as for the pointer", () => {
    expect(components).toMatch(/\.tip-host:hover \.tip/);
    expect(components).toMatch(/\.tip-host:focus-within \.tip/);
  });

  it("shows a chart value for keyboard focus as well as for the pointer, and does not animate for reduced motion", () => {
    expect(components).toMatch(/\.chart-svg \.cg:hover \.cg-tip/);
    expect(components).toMatch(/\.chart-svg \.cg:focus \.cg-tip/);
    expect(components).toMatch(/prefers-reduced-motion[^{]*\{[^}]*\.chart-svg \.cg-tip[^{]*\{[^}]*transition:\s*none/);
  });

  it("carries the same shadows as the token source (Tailwind's @theme is invisible to plain CSS)", () => {
    for (const [name, value] of Object.entries(shadows)) {
      expect(components).toContain(`--shadow-${name}: ${value};`);
    }
  });
});
