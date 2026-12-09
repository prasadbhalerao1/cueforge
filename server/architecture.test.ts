/**
 * @file Architecture test: dependency direction and the network boundary, checked over source text.
 * Owns: static rules CLAUDE.md promises (pure domain, UI never imports server code, one network client in the UI).
 * Does not: run app code.
 * Why: a boundary that only lives in docs erodes under time pressure; this fails CI instead.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const ROOT = fileURLToPath(new URL("../", import.meta.url));

/**
 * Product source files (tests excluded) under a folder.
 * @param folder - Folder relative to the repo root.
 * @returns Repo-relative POSIX paths.
 */
function sourceFiles(folder: string): string[] {
  const out: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (/\.tsx?$/.test(entry.name) && !/\.test\.tsx?$/.test(entry.name))
        out.push(relative(ROOT, path).split(sep).join("/"));
    }
  };
  walk(join(ROOT, folder));
  return out;
}

/**
 * Files whose code (comments removed) matches a pattern.
 * @param files - Repo-relative paths.
 * @param pattern - Pattern to look for.
 * @returns Offending paths.
 */
const matching = (files: string[], pattern: RegExp): string[] =>
  files.filter((file) =>
    pattern.test(
      readFileSync(join(ROOT, file), "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/^\s*\/\/.*$/gm, ""),
    ),
  );

const src = sourceFiles("src");
const domain = src.filter((file) => file.startsWith("src/domain/"));

describe("architecture", () => {
  it("keeps src/domain pure", () => {
    expect(
      matching(domain, /from\s+["'](react|hono|node:)|\bfetch\(|Date\.now\(\)|Math\.random\(\)/),
    ).toEqual([]);
  });

  it("never lets the UI import server code", () => {
    expect(matching(src, /from\s+["'][^"']*server\//)).toEqual([]);
  });

  it("sends every UI request through the typed API client", () => {
    expect(matching(src, /(?<![.\w])fetch\(|XMLHttpRequest|new WebSocket/)).toEqual([
      "src/lib/api-client.ts",
    ]);
  });
});
