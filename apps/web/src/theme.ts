import { useEffect, useRef } from "react";
import { flushSync } from "react-dom";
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
    if (!still() && !root.dataset.lamp) root.classList.add("theming");
    root.dataset.theme = theme;
    try { localStorage.setItem(KEY, theme); } catch { /* private mode: kept until the tab closes */ }
    const t = setTimeout(() => root.classList.remove("theming"), 260);
    return () => clearTimeout(t);
  }, [theme]); // eslint-disable-line react-hooks/exhaustive-deps
}

/**
 * Night spreads out from the moon button with a soft edge, and daylight pulls it back into the button.
 * Browsers that cannot draw this get the short fade from useTheme.
 */
export function switchTheme(next: Theme, apply: () => void) {
  const root = document.documentElement, doc = document as Document & { startViewTransition?: (f: () => void) => { finished: Promise<void> } };
  const b = [...document.querySelectorAll<HTMLElement>('button[aria-label^="Switch to"]')].map(e => e.getBoundingClientRect()).find(r => r.width > 0);
  if (still() || !doc.startViewTransition || !b || root.dataset.lamp) return apply();
  const x = b.left + b.width / 2, y = b.top + b.height / 2;
  root.style.setProperty("--lx", x + "px"); root.style.setProperty("--ly", y + "px");
  root.style.setProperty("--lmax", Math.ceil(Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)) + 140) + "px");
  root.dataset.lamp = next;
  const done = () => { delete root.dataset.lamp; };
  doc.startViewTransition(() => { flushSync(apply); root.dataset.theme = next; }).finished.then(done, done);
}
