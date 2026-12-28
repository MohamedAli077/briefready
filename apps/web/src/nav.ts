/** The browser's Back button: every entry in its history remembers where the page was scrolled to. */
const ys = new Map<number, number>();
let last = 0, cur = 0, timers: number[] = [];
type State = { k?: number; over?: string } | null;
const state = () => history.state as State;

/** Starts keeping the scroll position. Returns the function that stops it. */
export function keepScroll() {
  cur = state()?.k ?? 0; last = Math.max(last, cur);
  history.replaceState({ ...state(), k: cur }, "");
  const f = () => { ys.set(cur, window.scrollY); };
  window.addEventListener("scroll", f, { passive: true });
  return () => window.removeEventListener("scroll", f);
}
const stop = () => { timers.forEach(clearTimeout); timers = []; };
/** A new address. What was open on top of the page (a quick look) is not a place to come back to, so it is replaced. */
export function visit(url: string) {
  stop(); cur = ++last;
  if (state()?.over) history.replaceState({ k: cur }, "", url); else history.pushState({ k: cur }, "", url);
}
/** Called when the user went Back or Forward: puts the page where it was. The content can take a moment to appear. */
export function returned() {
  stop(); cur = state()?.k ?? 0;
  const y = ys.get(cur); if (y === undefined) return;
  const go = () => window.scrollTo({ top: y, behavior: "instant" });
  timers = [0, 80, 260].map((t, i) => window.setTimeout(() => { go(); if (i === 2) timers = []; }, t));
}
/** True while the page is being put back, so that nothing else scrolls it to the top. */
export const returning = () => timers.length > 0;
/** One step back inside the app, or the given screen when this is the first one. */
export const stepBack = (otherwise: () => void) => { if ((state()?.k ?? 0) > 0) history.back(); else otherwise(); };

/** Something opened on top of the page: Back closes it, and stays on the page. Returns the function for when it closes in another way. */
export function openOver(close: () => void) {
  const id = String(Math.random());
  history.pushState({ k: cur, over: id }, "");
  window.addEventListener("popstate", close);
  // Closed by a button: its entry goes too. When a new screen was opened from it, that screen has already taken its place.
  return () => { window.removeEventListener("popstate", close); setTimeout(() => { if (state()?.over === id) history.back(); }); };
}

/** To the message box, ready to type. */
export function toMessageBox() {
  document.getElementById("try")?.scrollIntoView({ behavior: "smooth" });
  document.getElementById("req")?.focus({ preventScroll: true });
}
