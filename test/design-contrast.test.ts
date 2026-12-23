import { describe, expect, it } from "vitest";
import { contrastRatio, hexToRgb, lightness } from "@shared/design/contrast";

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
});
