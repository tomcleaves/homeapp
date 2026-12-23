import { describe, expect, it } from "vitest";
import claudeMd from "../CLAUDE.md?raw";
import tokensCss from "../docs/design-tokens.css?raw";
import spec from "../docs/design-system.md?raw";

/** Every `--custom-property` name the generated stylesheet declares. */
const declared = new Set([...tokensCss.matchAll(/^\s*(--[a-z0-9-]+)\s*:/gm)].map((m) => m[1]!));

describe("docs/design-system.md", () => {
  it("only references tokens that exist in docs/design-tokens.css", () => {
    const used = [...new Set(spec.match(/--[a-z][a-z0-9-]*/g) ?? [])];
    expect(used.length, "the spec should name tokens").toBeGreaterThan(20);
    const unknown = used.filter((name) => !declared.has(name));
    expect(unknown, `not in the stylesheet: ${unknown.join(", ")}`).toEqual([]);
  });

  it("covers every section Claude needs to build from", () => {
    for (const heading of ["Colour", "Type", "Shape and depth", "Components", "Charts", "Dark mode", "Do and don't"]) {
      expect(spec, heading).toMatch(new RegExp(`^## ${heading}$`, "m"));
    }
  });

  it("states the chart empty cases and the money rule", () => {
    expect(spec).toMatch(/one point/i);
    expect(spec).toMatch(/total (of )?0|zero total/i);
    expect(spec).toContain("formatPence");
  });
});

describe("CLAUDE.md", () => {
  it("points at the design system spec and the generated tokens", () => {
    expect(claudeMd).toContain("docs/design-system.md");
    expect(claudeMd).toContain("docs/design-tokens.css");
  });
});
