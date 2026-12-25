import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

/** True when the person has asked their device for less movement. */
export const still = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Moves one marker under the selected button. The row carries its place in --x and --w, so nothing else shifts. */
export function useGlide(row: RefObject<HTMLElement>, selected: string, on: unknown) {
  useLayoutEffect(() => {
    const el = row.current; if (!el) return;
    const place = () => {
      const b = el.querySelector<HTMLElement>(selected);
      el.style.setProperty("--w", (b?.offsetWidth ?? 0) + "px"); if (b) el.style.setProperty("--x", b.offsetLeft + "px");
      // On a phone the row can be wider than the screen: a soft edge shows that there is more.
      el.toggleAttribute("data-more", el.scrollWidth - el.clientWidth - el.scrollLeft > 6);
    };
    place();
    const b = el.querySelector<HTMLElement>(selected);
    if (b && el.scrollWidth > el.clientWidth) el.scrollTo({ left: b.offsetLeft - (el.clientWidth - b.offsetWidth) / 2, behavior: el.dataset.ready && !still() ? "smooth" : "auto" });
    const t = requestAnimationFrame(() => { el.dataset.ready = "1"; }); // no sliding in from the left the first time
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(place) : null; ro?.observe(el); [...el.children].forEach(c => ro?.observe(c));
    el.addEventListener("scroll", place, { passive: true });
    return () => { cancelAnimationFrame(t); ro?.disconnect(); el.removeEventListener("scroll", place); };
  }, [on]); // eslint-disable-line react-hooks/exhaustive-deps
}

/** A number that counts from its old value to the new one. It never starts from a value the project did not have. */
export function useCount(value: number, ms = 450): number {
  const [shown, setShown] = useState(value), at = useRef(value);
  useEffect(() => {
    const from = at.current; if (from === value) return;
    if (still() || document.hidden) { at.current = value; setShown(value); return; }
    const t0 = performance.now(); let f = 0;
    const tick = (t: number) => { const k = Math.min(1, (t - t0) / ms); at.current = Math.round(from + (value - from) * (1 - Math.pow(1 - k, 3))); setShown(at.current); if (k < 1) f = requestAnimationFrame(tick); };
    f = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(f);
  }, [value, ms]);
  return shown;
}
