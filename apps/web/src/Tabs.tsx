import { useEffect, useRef } from "react";
import { still, useGlide } from "./motion";

/** A row of small tabs, so a screen shows one thing at a time. */
export default function Tabs<T extends string>({ items, on, pick, label }: { items: [T, string, number?][]; on: T; pick: (t: T) => void; label: string }) {
  const row = useRef<HTMLDivElement>(null), last = useRef(on);
  useGlide(row, "[aria-selected=true]", on);
  // What the tab opens comes in from the side it lies on. It is only moved, never rebuilt, so nothing typed is lost.
  useEffect(() => {
    const at = (k: T) => items.findIndex(([x]) => x === k), dir = Math.sign(at(on) - at(last.current)); last.current = on;
    if (!dir || still()) return;
    for (let el = row.current?.nextElementSibling; el; el = el.nextElementSibling) el.animate?.([{ opacity: 0, transform: `translateX(${dir * 10}px)` }, { opacity: 1, transform: "none" }], { duration: 200, easing: "cubic-bezier(.16,1,.3,1)" });
  }, [on]); // eslint-disable-line react-hooks/exhaustive-deps
  const move = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0, end = e.key === "Home" ? 0 : e.key === "End" ? items.length - 1 : -1; if (!d && end < 0) return;
    const to = d ? (items.findIndex(([k]) => k === on) + d + items.length) % items.length : end;
    e.preventDefault(); pick(items[to][0]); (e.currentTarget.children[to] as HTMLElement).focus();
  };
  return (<div className="tabs" role="tablist" aria-label={label} onKeyDown={move} ref={row}>{items.map(([k, t, n]) =>
    <button key={k} type="button" role="tab" aria-selected={on === k} tabIndex={on === k ? 0 : -1} onClick={() => pick(k)}>{t}{n !== undefined && <b>{n}</b>}</button>)}</div>);
}
