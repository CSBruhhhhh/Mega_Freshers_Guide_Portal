import { useEffect, useState } from "react";

/**
 * Theme preference. "system" follows the device; the other two pin it.
 *
 * The resolved theme lives on <html data-theme="dark|light">, which
 * globals.css keys every token off. It MUST be set before first paint, which
 * is why THEME_SCRIPT runs inline in <head> (layout.tsx) — setting it from a
 * React effect would flash the dark theme at light-mode users on every load.
 *
 * The script string lives in theme-script.ts: layout.tsx is a server component
 * and can't import this file, because it uses React hooks.
 */
export type ThemePref = "system" | "dark" | "light";

export { THEME_KEY } from "./theme-script";
import { THEME_KEY } from "./theme-script";

function resolve(pref: ThemePref): "dark" | "light" {
  if (pref !== "system") return pref;
  return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

function apply(pref: ThemePref) {
  document.documentElement.dataset.theme = resolve(pref);
}

export function useTheme(): [ThemePref, (pref: ThemePref) => void] {
  const [pref, setPrefState] = useState<ThemePref>("system");

  // Read the saved choice after mount. setTimeout, not rAF (see CLAUDE.md).
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(THEME_KEY);
        if (saved === "dark" || saved === "light" || saved === "system") {
          setPrefState(saved);
        }
      } catch {
        /* storage blocked — stay on system */
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // "System" must track the device live, e.g. a phone switching at sunset.
  useEffect(() => {
    if (pref !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: light)");
    const onChange = () => apply("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [pref]);

  function setPref(next: ThemePref) {
    setPrefState(next);
    apply(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      /* not fatal — the choice just won't survive a reload */
    }
  }

  return [pref, setPref];
}
