import { describe, expect, it } from "vitest";
import appCss from "../src/index.css?raw";
import tokensCss from "../docs/design-tokens.css?raw";
import { tokensToCss } from "@shared/design/css";
import { fontStacks, motion, radii, shadows, themes } from "@shared/design/tokens";

const css = tokensToCss({ themes, radii, fontStacks, shadows, motion });

/** The text inside the first `selector { … }` block. The blocks involved never nest. */
function block(source: string, selector: string): string {
  const start = source.indexOf(`${selector} {`);
  if (start < 0) return "";
  return source.slice(start, source.indexOf("}", start));
}

/** Custom properties declared in a block (`--name: value;` → `--name`). */
function declared(blockText: string): string[] {
  return [...blockText.matchAll(/^\s*(--[a-z0-9-]+)\s*:/gm)].map((m) => m[1]!);
}

describe("generated design tokens", () => {
  it("defines every token the app's stylesheet defines today, in :root and .dark", () => {
    for (const selector of [":root", ".dark"]) {
      const ours = declared(block(css, selector));
      const theirs = declared(block(appCss, selector));
      expect(theirs.length, `parsed ${selector} from src/index.css`).toBeGreaterThan(10);
      for (const name of theirs) expect(ours, `${selector} lacks ${name}`).toContain(name);
    }
  });

  it("docs/design-tokens.css is up to date (run pnpm design:build)", () => {
    expect(tokensCss).toBe(css);
  });

  it("maps every colour token to a tailwind --color-* name", () => {
    const theme = block(css, "@theme inline");
    for (const name of Object.keys(themes.light)) {
      expect(theme, name).toContain(`--color-${name.slice(2)}: var(${name});`);
    }
  });

  it("keeps the dark theme's token set identical to light", () => {
    expect(Object.keys(themes.dark).sort()).toEqual(Object.keys(themes.light).sort());
  });

  it("sets Nunito for UI, Fredoka for headings, and keeps font-serif working for existing headings", () => {
    const theme = block(css, "@theme inline");
    expect(theme).toMatch(/--font-sans:[^;]*Nunito/);
    expect(theme).toMatch(/--font-heading:[^;]*Fredoka/);
    expect(theme).toContain("--font-serif: var(--font-heading);");
  });

  it("defines card and pill radii and the tinted shadows", () => {
    expect(block(css, "@theme inline")).toContain("--radius-card: 1rem;");
    expect(block(css, "@theme inline")).toContain("--radius-pill: 9999px;");
    expect(block(css, "@theme")).toContain("--shadow-md:");
  });
});
