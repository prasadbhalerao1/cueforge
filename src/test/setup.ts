/**
 * @file Test setup for jsdom tests: DOM matchers and cleanup.
 * Owns: global test hooks.
 * Does not: mock the network (each test uses MSW or a stub explicitly).
 * Why: every UI test starts from a clean document.
 */
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(() => {
  cleanup();
});
