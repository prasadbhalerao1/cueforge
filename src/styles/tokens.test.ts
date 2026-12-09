/**
 * @file Checks every text/background token pair in both themes against WCAG AA.
 * Owns: the list of pairs the UI actually uses.
 * Does not: test component markup (axe does).
 * Why: contrast regressions are invisible in review; this fails the build instead.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { AA_TEXT_RATIO, contrastRatio } from "../domain/contrast.ts";

const css = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");
const [light = "", dark = ""] = css.split(':root[data-theme="dark"]');

/**
 * Reads a token value from one theme block.
 * @param block - CSS text of one theme.
 * @param name - Token name without the leading dashes.
 * @returns The hex value, or "" when missing (which then fails the contrast check).
 */
function token(block: string, name: string): string {
  return new RegExp("--" + name + String.raw`:\s*(#[0-9a-f]{6})`, "i").exec(block)?.[1] ?? "";
}

const PAIRS = [
  ["color-ink", "color-bg"],
  ["color-ink", "color-surface"],
  ["color-ink-muted", "color-surface"],
  ["color-accent-ink", "color-accent"],
  ["color-accent", "color-surface"],
  ["color-ok", "color-surface"],
  ["color-accent", "color-bg"],
  ["color-warn", "color-surface"],
  ["color-surface", "color-warn"],
  ["color-danger", "color-surface"],
  ["color-ink-muted", "color-bg"],
] as const;

describe.each([
  ["light", light],
  ["dark", dark],
])("%s theme", (_name, block) => {
  it.each(PAIRS)("%s on %s meets AA", (fg, bg) => {
    expect(contrastRatio(token(block, fg), token(block, bg))).toBeGreaterThanOrEqual(AA_TEXT_RATIO);
  });
});
