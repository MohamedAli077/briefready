import { useState } from "react";
import type { Question, Requirement } from "../types";
import { stairs } from "./model";

const WORDS = ["", "A complete answer can take", "Two complete answers can take"];
const wrap = (s: string, n: number) => s.split(" ").reduce<string[]>((l, w) => { const last = l[l.length - 1]; if (last !== undefined && (last + " " + w).length <= n) l[l.length - 1] = last + " " + w; else l.push(w); return l; }, []);

/** Step 2: every open question as a stair, so the most useful ones are obvious. */
export default function Stairs({ reqs, type, weights, questions, picked, pickOnly, pickAll, focus, open }: {
  /** The tour always shows the chart. Otherwise the user unfolds it. */ open: boolean;
  reqs: Requirement[]; type: string; weights: Record<string, number>; questions: Question[];
  picked: (id: string) => boolean; pickOnly: (ids: string[]) => void; pickAll: () => void; focus: (id: string) => void;
}) {
  const [show, setShow] = useState(false);
  const { now, steps } = stairs(reqs, type, questions, weights);
  if (!steps.length) return null;
  const shown = steps.slice(0, 7), top = shown.slice(0, 2), n = shown.length + 1;
  const H = 330, base = 318, sx = 20, sy = 12, w = (1000 - sx - 2) / n;
  const y = (v: number) => base - 40 - (v / 100) * (base - 40 - 48);
  const only = top.every(s => picked(s.id)) && questions.every(q => q.id.startsWith("O-") || top.some(s => s.id === q.id) || !picked(q.id));
  const block = (i: number, v: number, cls: string, lines: string[], id?: string, full?: string) => { const x = 1 + i * w, t = y(v); return (
    <g key={i} className={"vst " + cls} style={{ ["--i" as string]: i }} {...(id ? { role: "button", tabIndex: 0, "aria-label": `${full} A complete answer can take the score to ${v}.`, onClick: () => focus(id), onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); focus(id); } } } : {})}>
      <path className="f1" d={`M${x} ${t}h${w}V${base}h${-w}Z`} /><path className="f2" d={`M${x} ${t}l${sx} ${-sy}h${w}l${-sx} ${sy}Z`} /><path className="f3" d={`M${x + w} ${t}l${sx} ${-sy}V${base}h${-sx}Z`} />
      <text x={x + (i ? 26 : 14)} y={t + 27} className="sv">{v}</text>
      {lines.slice(0, Math.max(1, Math.floor((base - t - 34) / 16))).map((l, k) => <text key={k} x={x + (i ? 26 : 14)} y={t + 47 + k * 16} className="sl">{l}</text>)}
    </g>); };
  const at = (i: number, v: number): [number, number] => [1 + i * w + w / 2 + sx / 2, y(v) - sy / 2];
  const path = [at(0, now), ...top.map((s, i) => at(i + 1, s.score))];
  const end = path[path.length - 1];
  return (<section className="stairs" aria-label="What each answer is worth">
    <header><div><h2>{WORDS[top.length]} you from {now} to {top[top.length - 1].score}</h2><p>The rest can wait. <button className="link" aria-expanded={show || open} onClick={() => setShow(v => !v)}>{show || open ? "Hide the chart" : "See what each answer can add"}</button></p></div>
      {steps.length > 2 && (only ? <button className="rbtn" onClick={pickAll}>Ask all questions</button> : <button className="rbtn p" onClick={() => pickOnly(top.map(s => s.id))}>Ask only these two</button>)}</header>
    {(show || open) && <><ol className="stairl"><li><span>You are here</span><em>{now}</em><i style={{ ["--p" as string]: now / 100 }} /></li>{shown.map((s, i) => <li key={s.id} className={i < top.length ? "hot" : ""}><button onClick={() => focus(s.id)}><span>{s.question.replace(/\?.*$/, "?")}</span><em>{s.score}</em><i style={{ ["--p" as string]: s.score / 100 }} /></button></li>)}</ol>
    <div className="vscroll"><svg key={now + "-" + steps.length} viewBox={`0 0 1000 ${H}`} role="group" aria-label={`Score now ${now} out of 100`}>
      {/* drawn from the back so each stair overlaps the next */}
      {shown.map((s, i) => block(i + 1, s.score, (i < top.length ? "hot" : "") + (picked(s.id) ? "" : " off"), wrap(s.question.replace(/\?.*$/, "?"), Math.floor((w - 28) / 7.2)), s.id, s.question)).reverse()}
      {block(0, now, "now", ["You are here"])}
      {path.slice(1).map(([bx, by], i) => { const [ax, ay] = path[i]; const lift = Math.min(ay, by) - 46; return <path key={i} className="hop" pathLength={1} style={{ ["--i" as string]: i }} d={`M${ax} ${ay - 9}C${ax + 8} ${lift} ${bx - 14} ${lift} ${bx} ${by - 9}`} />; })}
      <circle className="ball" cx={end[0]} cy={end[1] - 9} r="8" />
    </svg></div>
    {steps.length > shown.length && <p className="vnote">{steps.length - shown.length} smaller question{steps.length - shown.length === 1 ? " is" : "s are"} listed below.</p>}</>}
  </section>);
}
