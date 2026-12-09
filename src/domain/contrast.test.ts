/**
 * @file Tests for the contrast maths.
 * Owns: known reference ratios and invalid input.
 * Does not: check the app's tokens (src/styles/tokens.test.ts does).
 * Why: the token check is only as good as this maths.
 */
import { describe, expect, it } from "vitest";
import { contrastRatio } from "./contrast.ts";

describe("contrastRatio", () => {
  it.each([
    ["#000000", "#ffffff", 21],
    ["#ffffff", "#000000", 21],
    ["#777777", "#777777", 1],
  ])("%s on %s is %d", (fg, bg, ratio) => {
    expect(contrastRatio(fg, bg)).toBeCloseTo(ratio, 1);
  });

  it("rejects values that are not #rrggbb", () => {
    expect(() => contrastRatio("red", "#ffffff")).toThrow(/Not a #rrggbb/);
  });
});
