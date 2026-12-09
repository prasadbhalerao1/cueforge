/**
 * @file Colour theme control.
 * Owns: the document theme and browser preference.
 * Does not: affect stored plans.
 * Why: organisers can choose a comfortable palette.
 * States: light or dark. A11y: native toggle with pressed state.
 */
import { useState } from "react";
import { Moon } from "lucide-react";
import { toggleTheme, isDark } from "./lib/public-page.ts";

/**
 * Theme switch.
 * @returns Accessible toggle.
 */
export function ThemeToggle() {
  const [dark, setDark] = useState(isDark);
  return (
    <button
      type="button"
      aria-pressed={dark}
      data-theme-toggle=""
      onClick={() => {
        setDark(toggleTheme());
      }}
      className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm transition-colors duration-150 hover:bg-bg"
    >
      <Moon size={16} strokeWidth={1.5} aria-hidden="true" />
      Dark mode
    </button>
  );
}
