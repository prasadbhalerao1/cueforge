/**
 * @file Colour theme control.
 * Owns: the document theme and browser preference.
 * Does not: affect stored plans.
 * Why: organisers can choose a comfortable palette.
 * States: light or dark. A11y: native toggle with pressed state.
 */
import { useState } from "react";
import { Moon } from "lucide-react";

/**
 * Theme switch.
 * @returns Accessible toggle.
 */
export function ThemeToggle() {
  const [dark, setDark] = useState(document.documentElement.dataset.theme === "dark");
  function toggle() {
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    setDark(!dark);
    try {
      localStorage.setItem("cueforge.theme", next);
    } catch {
      /* Still applies to this page. */
    }
  }
  return (
    <button
      type="button"
      aria-pressed={dark}
      onClick={toggle}
      className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm hover:bg-bg"
    >
      <Moon size={16} aria-hidden="true" />
      Dark mode
    </button>
  );
}
