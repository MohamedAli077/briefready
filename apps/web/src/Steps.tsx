import { useEffect, useRef, useState } from "react";
import { useCount, useGlide } from "./motion";
import type { Requirement } from "./types";
import { diffReqs } from "./merge";

/** The four steps, with one line that moves to the open one. */
export function StepBar({ steps, at, go, asks, signed }: { signed?: boolean; steps: { label: string; short: string; desc: string }[]; at: number; go: (i: number) => void; asks: number }) {
  const row = useRef<HTMLElement>(null);
  useGlide(row, "[aria-current]", at);
  return (<nav className="csteps" aria-label="Workflow steps" ref={row}>{steps.map((s, i) => { const on = at === i; return (
    <button key={s.label} className={"cstep" + (on ? " on" : "")} aria-current={on ? "step" : undefined} title={s.desc} onClick={() => go(i)}><em>{i + 1}</em>{i === 2 && signed ? "Approved" : s.short}{i === 1 && asks > 0 && <span>{asks}</span>}</button>); })}</nav>);
}

/** The score. When it moves it counts to the new value and says what moved it, also when it goes down. */
export function Ready({ approved, value, reqs, pid, open, left, ask }: { /** The client said yes. */ approved: boolean; value: number; reqs: Requirement[]; pid: string; open: () => void; /** After the yes: how many points are still open. The score would look like the yes was only half a yes. */ left?: number; ask: () => void }) {
  const shown = useCount(value), was = useRef({ value, reqs, pid }), [move, setMove] = useState<{ by: number; why: string } | null>(null);
  useEffect(() => {
    const old = was.current; was.current = { value, reqs, pid };
    if (old.pid !== pid) { setMove(null); return; }
    if (old.value === value) return;
    const all = diffReqs(old.reqs, reqs), gone = old.reqs.length - reqs.length;
    setMove({ by: value - old.value, why: all.length === 1 ? all[0].label : all.length ? `${all.length} points changed` : gone > 0 ? "A point was removed" : "The weights or the type changed" });
  }, [value, pid]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (!move) return; const t = setTimeout(() => setMove(null), 5000); return () => clearTimeout(t); }, [move]);
  // A clear brief is not a yes. Close to the end the two are easily mixed up, so it is said.
  const wait = !approved && value >= 75 ? ", not approved yet" : "";
  if (left) return <button className="chscore" onClick={ask} title="See the open points"><b>{left}</b> {left === 1 ? "point" : "points"} still open</button>;
  return (<button className="chscore" onClick={open} title="How the score works"><span aria-hidden="true"><b>{shown}%</b> of the brief clear{wait}</span><span className="vh">{value}% of the brief is clear{wait}</span>
    {move && <small className={"chmove" + (move.by < 0 ? " down" : "")}><b>{move.by > 0 ? "+" : "−"}{Math.abs(move.by)}</b> {move.why}</small>}</button>);
}

/** What is really happening while a message is read. Each line changes only when that work starts or ends. */
export function Reading({ busy, checking, points }: { busy: boolean; checking: boolean; points: number }) {
  if (!busy && !checking) return null;
  const line = (state: "done" | "now" | "next", text: string) => <li className={state}><i aria-hidden="true" />{text}<span className="vh">{state === "done" ? ", done" : state === "now" ? ", in progress" : ", next"}</span></li>;
  return (<section className="reading" aria-label="Reading the message" role="status"><ol>
    {line("done", `The built-in rules found ${points} point${points === 1 ? "" : "s"}`)}
    {line(busy ? "now" : "done", "The AI reads it too")}
    {line(busy ? "next" : "now", "The AI looks at the clear points a second time")}
  </ol><p>You can start working. Your own changes stay.</p></section>);
}
