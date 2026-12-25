import { useEffect, useRef } from "react";
import { still } from "./motion";

export type Theme = "light" | "dark";
const KEY = "briefready.theme";
/** The theme the person chose here before, else the one their device uses. index.html reads the same before the first paint. */
export const savedTheme = (): Theme => {
  try { const t = localStorage.getItem(KEY); if (t === "dark" || t === "light") return t; } catch { /* private mode */ }
  return window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
};
/** Puts the theme on the page. Colours fade over only while the user switches, never on the first paint. */
export function useTheme(theme: Theme) {
  const first = useRef(true), root = document.documentElement;
  if (first.current) root.dataset.theme = theme;
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (!still()) root.classList.add("theming");
    root.dataset.theme = theme;
    try { localStorage.setItem(KEY, theme); } catch { /* private mode: kept until the tab closes */ }
    const t = setTimeout(() => root.classList.remove("theming"), 260);
    return () => clearTimeout(t);
  }, [theme]); // eslint-disable-line react-hooks/exhaustive-deps
}
