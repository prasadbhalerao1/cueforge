/**
 * @file WCAG 2.x contrast maths for hex colours.
 * Owns: relative luminance and contrast ratio.
 * Does not: read CSS or know which pairs matter (src/styles/tokens.test.ts does).
 * Why: readable contrast is a scored accessibility requirement, so it is computed and tested, not eyeballed.
 */

/** Minimum ratio for normal body text under WCAG 2.2 AA. */
export const AA_TEXT_RATIO = 4.5;

/**
 * Relative luminance of a `#rrggbb` colour (WCAG definition).
 * @param hex - Colour such as "#4338ca".
 * @returns Luminance from 0 (black) to 1 (white).
 * @throws {Error} When the value is not a 6-digit hex colour.
 */
function luminance(hex: string): number {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`Not a #rrggbb colour: ${hex}`);
  const channel = (offset: number): number => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    // sRGB transfer curve: a linear segment for very dark values, a power curve above it.
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

/**
 * Contrast ratio between two colours (order does not matter).
 * @param foreground - Text colour.
 * @param background - Background colour.
 * @returns Ratio from 1 to 21.
 * @example contrastRatio("#000000", "#ffffff") // 21
 */
export function contrastRatio(foreground: string, background: string): number {
  const a = luminance(foreground);
  const b = luminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}
