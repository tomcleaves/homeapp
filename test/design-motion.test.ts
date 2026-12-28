import { describe, expect, it } from "vitest";
import motionCss from "../docs/design-motion.css?raw";
import spec from "../docs/design-system.md?raw";
import tokensCss from "../docs/design-tokens.css?raw";
import { animatedIcons } from "@shared/design/icons";
import { motion } from "@shared/design/tokens";

const css = motionCss.replace(/\/\*[\s\S]*?\*\//g, "");
const names = (re: RegExp) => [...new Set([...css.matchAll(re)].map((m) => m[1]!))].sort();
/** Each `@keyframes` body, by name. */
const keyframes = new Map([...css.matchAll(/@keyframes (mo-[a-z-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)].map((m) => [m[1]!, m[2]!]));

describe("docs/design-motion.css", () => {
  it("has a motion for every animated icon, and no rule for an icon that doesn't exist", () => {
    expect(names(/\.ani-([a-z-]+)/g)).toEqual(Object.keys(animatedIcons).sort());
  });

  it("only names icon parts that the drawings have", () => {
    for (const [, icon, part] of css.matchAll(/\.ani-([a-z-]+) \.(part-\d)/g)) {
      const node = animatedIcons[icon as keyof typeof animatedIcons].node;
      expect(node.some(([, attrs]) => (attrs as Record<string, string>).className === part), `${icon} ${part}`).toBe(true);
    }
  });

  it("uses every keyframe it declares, and declares every one it uses", () => {
    expect(keyframes.size).toBeGreaterThan(15);
    expect(names(/animation: (mo-[a-z-]+)/g)).toEqual([...keyframes.keys()].sort());
  });

  it("moves only what the browser can move without re-laying out the page", () => {
    for (const [name, body] of keyframes) {
      const props = [...body.matchAll(/([a-z-]+)\s*:/g)].map((m) => m[1]!);
      const allowed = ["transform", "opacity", "stroke-dashoffset", "animation-timing-function"];
      expect(props.filter((p) => !allowed.includes(p)), name).toEqual([]);
    }
  });

  it("never loops, and no gesture runs past 600ms", () => {
    expect(css).not.toMatch(/infinite|animation-iteration-count/);
    for (const [name, value] of Object.entries(motion)) {
      if (name.startsWith("duration-")) expect(parseInt(value), name).toBeLessThanOrEqual(600);
    }
  });

  it("reads only tokens, and has no hex colours", () => {
    const declared = new Set([...`${tokensCss.replace(/@theme[^{]*\{[^}]*\}/g, "")}${css}`.matchAll(/(--[a-z0-9-]+)\s*:/g)].map((m) => m[1]!));
    expect(names(/var\((--[a-z0-9-]+)/g).filter((v) => !declared.has(v))).toEqual([]);
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
  });

  it("turns everything off for reduced motion", () => {
    const off = css.slice(css.indexOf("@media (prefers-reduced-motion: reduce)"));
    for (const selector of ['[class*="ani-"]', '[class*="ani-"] *', '[class*="mo-"]', '[class*="mo-"]::before']) expect(off).toContain(selector);
    expect(off).toMatch(/animation: none !important; transition: none !important/);
  });

  it("lifts cards only for a real pointer", () => {
    expect(css).toMatch(/@media \(hover: hover\) and \(pointer: fine\) \{ \.mo-lift:hover/);
  });
});

describe("the spec's Motion section", () => {
  it("names every icon and every motion class", () => {
    const section = spec.slice(spec.indexOf("## Motion"), spec.indexOf("## Dark mode"));
    for (const icon of Object.keys(animatedIcons)) expect(section, icon).toContain(`\`${icon}\``);
    for (const cls of names(/\.(mo-[a-z]+)/g)) expect(section, cls).toContain(cls);
  });
});
