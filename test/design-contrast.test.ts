import { describe, expect, it } from "vitest";
import { contrastRatio, cvdDistance, hexToRgb, lightness } from "@shared/design/contrast";

describe("contrast maths", () => {
  it("black on white is 21:1", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 1);
  });

  it("#777777 on white is about 4.48:1", () => {
    expect(contrastRatio("#777777", "#ffffff")).toBeCloseTo(4.48, 1);
  });

  it("is symmetric", () => {
    expect(contrastRatio("#2f6fb5", "#ffcadb")).toBeCloseTo(contrastRatio("#ffcadb", "#2f6fb5"), 10);
  });

  it("reads 3-digit and upper-case hex", () => {
    expect(hexToRgb("#FFF")).toEqual([255, 255, 255]);
    expect(hexToRgb("#BFE0FF")).toEqual([191, 224, 255]);
  });

  it("CIE lightness runs from 0 (black) to 100 (white)", () => {
    expect(lightness("#ffffff")).toBeCloseTo(100, 1);
    expect(lightness("#000000")).toBeCloseTo(0, 1);
  });

  describe("colour-blind distance (Machado 2009 simulation, OKLab distance x100)", () => {
    it("is zero for the same colour and larger for colours that are further apart", () => {
      expect(cvdDistance("#2765A4", "#2765A4", "protan")).toBe(0);
      expect(cvdDistance("#2765A4", "#D24172", "protan")).toBeGreaterThan(cvdDistance("#2765A4", "#2F6FB5", "protan"));
    });

    it("matches the published reference implementation on two known pairs", () => {
      // Figures printed by the dataviz skill's validate_palette.js for these exact pairs.
      expect(cvdDistance("#D24172", "#2765A4", "protan")).toBeCloseTo(8.4, 1);
      expect(cvdDistance("#D6ABE5", "#5AAAE4", "protan")).toBeCloseTo(4.5, 1);
    });

    it("is the same whichever colour is passed first", () => {
      expect(cvdDistance("#D24172", "#2765A4", "deutan")).toBeCloseTo(cvdDistance("#2765A4", "#D24172", "deutan"), 10);
    });
  });
});
