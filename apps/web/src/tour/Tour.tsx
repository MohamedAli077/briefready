import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { PHASES, STOPS } from "./stops";

interface Box { top: number; left: number; width: number; height: number }
const GAP = 10, CARD = 360, PLAY_MS = 7000;

/** A guided walk through the demo. It dims the page and points at one thing at a time. */
export default function Tour({ at, play, setPlay, next, back, close, tryOwn }: { at: number; play: boolean; setPlay: (on: boolean) => void; next: () => void; back: () => void; close: () => void; tryOwn: () => void }) {
  const [box, setBox] = useState<Box | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const stop = STOPS[at], last = at === STOPS.length - 1;
  useEffect(() => {
    let tries = 0, lastY = -1, seen = "";
    const look = () => {
      const el = document.querySelector<HTMLElement>(stop.target); if (!el) return;
      const r0 = el.getBoundingClientRect(), small = innerWidth < 720, bar = innerWidth > 820 && !el.closest(".ch") ? 116 : 0, // the pinned project header
         room = innerHeight - (small ? 330 : 0);
      // Tall targets start under the top bar, short ones sit in the middle of the free space.
      const y = scrollY + r0.top - (r0.height > room * 0.6 ? (small ? 24 : bar + 24) : (room - r0.height) / 2);
      const want = Math.round(Math.max(0, Math.min(y, document.documentElement.scrollHeight - innerHeight)));
      // Other parts of the page scroll too and can cancel this, so try again once everything is still.
      if (tries < 5 && Math.abs(scrollY - want) > 24 && (tries === 0 || scrollY === lastY)) { tries++; window.scrollTo({ top: want, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" }); }
      lastY = scrollY;
      const r = el.getBoundingClientRect(), top = Math.max(bar + 8, r.top - GAP), left = Math.max(8, r.left - GAP);
      const b = { top, left, width: Math.min(innerWidth - 8, r.right + GAP) - left, height: Math.max(40, Math.min(innerHeight - 8 - (innerWidth < 720 ? (card.current?.offsetHeight ?? 210) + 14 : 0), r.bottom + GAP) - top) };
      const k = JSON.stringify(b); if (k !== seen) { seen = k; setBox(b); }
    };
    look(); const t = setInterval(look, 100); // the page animates and scrolls, so keep following the target
    return () => clearInterval(t);
  }, [at, stop.target]);
  useEffect(() => { card.current?.focus({ preventScroll: true }); }, [at]);
  useEffect(() => { if (!play) return; if (last) { setPlay(false); return; } const t = setTimeout(next, PLAY_MS); return () => clearTimeout(t); }, [play, at]); // eslint-disable-line react-hooks/exhaustive-deps
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") close();
    else if (e.key === "ArrowRight" && !last) next();
    else if (e.key === "ArrowLeft" && at > 0) back();
    else if (e.key === "Tab") { const f = [...card.current!.querySelectorAll<HTMLElement>("button:not(:disabled)")], a = document.activeElement; if (e.shiftKey ? a === f[0] || a === card.current : a === f[f.length - 1]) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } return; }
    else return;
    e.preventDefault(); e.stopPropagation();
  };
  // Beside the target when there is room, otherwise in the corner of the page that hides least of it.
  const h = card.current?.offsetHeight ?? 230, W = innerWidth, H = innerHeight;
  const spot = !box || W < 720 ? undefined : box.left + box.width + CARD + 24 < W ? { left: box.left + box.width + 14, top: Math.min(Math.max(16, box.top), H - h - 16) }
    : box.top + box.height + h + 24 < H ? { left: Math.min(box.left, W - CARD - 16), top: box.top + box.height + 14 }
    : box.top - h - 24 > 0 ? { left: Math.min(box.left, W - CARD - 16), top: box.top - h - 14 }
    : box.left - CARD - 24 > 0 ? { left: box.left - CARD - 14, top: Math.max(16, H - h - 28) } : { left: W - CARD - 28, top: H - h - 28 };
  // Outside the app, so nothing on the page can move it.
  return createPortal(<div className="tour" onKeyDown={keys}>
    <div className="tshield" />
    {box && <div className="tspot" style={box} />}
    <div className="tcard" ref={card} role="dialog" aria-modal="true" aria-labelledby="tt" aria-describedby="tx" tabIndex={-1} style={spot}>
      <ol className="tphases" aria-hidden="true">{PHASES.map((name, p) => <li key={name} className={p === stop.phase ? "on" : p < stop.phase ? "was" : ""}><span>{STOPS.map((x, i) => x.phase === p && <i key={i} className={i <= at ? "was" : ""}>{i === at && play && <u style={{ animationDuration: PLAY_MS + "ms" }} />}</i>)}</span>{name}</li>)}</ol>
      <h2 id="tt">{stop.title}</h2><p id="tx">{stop.text}</p>
      <div className="tact">{last ? <><button className="rbtn p" onClick={tryOwn}>Try your own message</button><button className="rbtn" onClick={close}>Explore this demo</button></>
        : <><button className="rbtn p" onClick={next}>{stop.next ?? "Next"}</button>{at > 0 && <button className="rbtn" onClick={back}>Back</button>}<button className="rbtn" aria-pressed={play} onClick={() => setPlay(!play)}>{play ? "Pause" : "Play"}</button><button className="link" onClick={close}>End tour</button></>}</div>
      <span className="vh" aria-live="polite">Demo project. {PHASES[stop.phase]}. Stop {at + 1} of {STOPS.length}</span>
    </div>
  </div>, document.body);
}
