import { useMemo, useState } from "react";
import { name, type Change } from "../change";
import type { Finding } from "../deal/work";
import { scopeHistory, type Step } from "../history";
import { moments } from "./model";

const KIND: Record<string, [string, string]> = { new: ["New work", "bad"], over: ["Over the limit", "bad"], urgent: ["Rush", "bad"], maintenance: ["Upkeep", "mid"], changed: ["Changed", "mid"], removed: ["Removed", "mid"], defect: ["Possible bug", "mid"] };
/** One card after the yes: an offer that was made, or a request still being looked at. */
export interface After { id: string; title: string; sub: string; tone: "bad" | "mid" | "ok" }
const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

/** The project's score message by message, the approval, and what was asked for after it. */
export default function Life({ steps, type, weights, score, signedAt, who, asked, offers = [] }: { steps: Step[]; type: string; weights: Record<string, number>; score: number; signedAt?: string; who: string; asked: Finding[]; offers?: After[] }) {
  const ms = useMemo(() => moments(scopeHistory(steps.filter(s => s.text.trim()), type, weights)), [steps, type, weights]);
  const [on, setOn] = useState<number | null>(null);
  if (!ms.length) return null;
  const extra: After[] = [...offers, ...asked.filter(c => KIND[c.kind]).map((c): After => ({ id: c.id, title: name(c as Change), sub: KIND[c.kind][0] + (c.kind === "changed" && c.signed ? `, was ${cut(c.signed.replace(/^[^:]+:\s*/, ""), 16)}` : ""), tone: KIND[c.kind][1] as After["tone"] }))];
  const L = 44, T = 64, B = 330, split = 730, R = 992;
  const y = (v: number) => B - (v / 100) * (B - T);
  const x = (i: number) => L + 26 + (i * (split - L - 60)) / Math.max(ms.length, 2);
  const line = ms.reduce((d, m, i) => d + (i ? `H${x(i)}V${y(m.score)}` : `M${x(0)} ${y(0)}V${y(m.score)}`), "");
  const last = ms[ms.length - 1], jump = Math.abs(score - last.score) > 0;
  const nx = split - 34; // decisions made by the user or found by the AI, after the last message
  const d = line + (jump ? `H${nx}V${y(score)}` : "") + `H${split}`;
  const sel = on === null ? null : ms[on];
  const room = (split - L - 60) / Math.max(ms.length, 2), chars = Math.max(9, Math.floor(room / 7.4));
  return (<section className="life" aria-label="Life of this project">
    <header><div><h2>Life of this project</h2><p>How ready it was to quote, message by message, and what was asked for after the yes.</p></div></header>
    {/* Phones get the same story from top to bottom, in readable text. */}
    <ol className="lifel">{ms.map((m, i) => <li key={i}><button aria-expanded={on === i} onClick={() => setOn(on === i ? null : i)}><span><b>{m.title}</b><small>{m.when}{m.detail ? `. ${m.detail}` : ""}</small></span><em>{m.score}</em><i style={{ ["--p" as string]: m.score / 100 }} /></button>{on === i && <q>{cut(m.version.step.text.trim(), 220)}</q>}</li>)}
      <li className={signedAt ? "yes" : "nowl"}><div><span><b>{signedAt ? `${who[0].toUpperCase() + who.slice(1)} said yes` : "Today"}</b><small>{signedAt ? signedAt.replace(/,.*$/, "") : "Not approved yet"}</small></span><em>{score}</em><i style={{ ["--p" as string]: score / 100 }} /></div></li>
      {extra.map(c => <li key={c.id} className={"ex " + c.tone}><div><span><b>{c.title}</b><small>{c.sub}</small></span></div></li>)}
      {extra.length === 0 && <li className="ex"><div><span><small>{signedAt ? "New requests land here" : "Extra work starts after the client’s yes"}</small></span></div></li>}</ol>
    <div className="vscroll"><svg viewBox="0 0 1000 372" role="group" aria-label={`From ${ms[0].score} to ${score} out of 100 over ${ms.length} messages`}>
      <defs><linearGradient id="lifeg" x2="0" y2="1"><stop offset="0" className="g0" /><stop offset="1" className="g1" /></linearGradient>
        <pattern id="lifeh" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="11" height="11" className="h0" /><path d="M0 0V11" className="h1" /></pattern></defs>
      {[0, 25, 50, 75, 100].map(v => <g key={v}><path className="gl" d={`M${L} ${y(v)}H${R}`} /><text x={L - 8} y={y(v) + 4} textAnchor="end" className="ax">{v}</text></g>)}
      <rect x={split} y={T - 34} width={R - split} height={B - T + 34} fill="url(#lifeh)" className="after" />
      <path className="area" d={d + `V${y(0)}Z`} fill="url(#lifeg)" /><path className="ln" pathLength={1} d={d} />
      {ms.map((m, i) => { const same = i > 0 && ms[i - 1].score === m.score; return <g key={i} className={"pt" + (on === i ? " on" : "")} style={{ ["--i" as string]: i }} role="button" tabIndex={0} aria-pressed={on === i} aria-label={`${m.when}: ${m.title}. ${m.detail}. Score ${m.score}.`}
        onClick={() => setOn(on === i ? null : i)} onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOn(on === i ? null : i); } }}>
        <rect x={x(i) - 14} y={T - 30} width={room} height={B - T + 60} fill="transparent" />
        <text x={x(i) + (same ? 0 : 4)} y={y(m.score) - (m.detail ? 30 : 16)} className="tt">{cut(m.title, chars)}</text>{m.detail && <text x={x(i) + (same ? 0 : 4)} y={y(m.score) - 14} className="ts">{cut(m.detail, Math.floor(room / 6.1))}</text>}
        <circle cx={x(i)} cy={y(m.score)} r="7" /><text x={x(i)} y={B + 22} textAnchor="middle" className="ax">{cut(m.when, 12)}</text></g>; })}
      <g className="yes"><path d={`M${split} ${T - 34}V${B}`} className="wall" />
        {signedAt ? <><circle cx={split} cy={y(score)} r="12" /><path d={`M${split - 5.5} ${y(score)}l4 4 7.5-8`} className="tick" /></> : <circle cx={split} cy={y(score)} r="7" className="nowpt" />}
        <text x={split - 10} y={T - 18} textAnchor="end" className="tt">{signedAt ? `${cut(who[0].toUpperCase() + who.slice(1), 16)} said yes` : `Now: ${score}`}</text>
        <text x={split} y={B + 22} textAnchor="middle" className="ax">{signedAt ? signedAt.replace(/\s\d{4},.*$/, "") : "Today"}</text></g>
      <text x={(split + R) / 2} y={B + 22} textAnchor="middle" className="ax">{signedAt ? "After approval" : "Not approved yet"}</text>
      {extra.slice(0, 4).map((c, i) => { const yy = T - 8 + i * 64; return <g key={c.id} className={"ask " + c.tone} style={{ ["--i" as string]: i }}><rect x={split + 18} y={yy} width={R - split - 36} height="52" rx="11" /><text x={split + 32} y={yy + 22} className="tt">{cut(c.title, 26)}</text><text x={split + 32} y={yy + 40} className="ts k">{cut(c.sub, 32)}</text></g>; })}
      {extra.length === 0 && <g><rect x={split + 40} y={176} width={R - split - 80} height="50" rx="11" className="hint" /><text x={(split + R) / 2} y={206} textAnchor="middle" className="ts">{signedAt ? "New requests land here" : "Starts after the client’s yes"}</text></g>}
      {extra.length > 4 && <text x={(split + R) / 2} y={B - 8} textAnchor="middle" className="ts">and {extra.length - 4} more</text>}
    </svg></div>
    <div className="lifeq" aria-live="polite">{sel ? <><b>{sel.version.step.label}</b><q>{cut(sel.version.step.text.trim(), 220)}</q></> : <p>Point at a moment to read the message behind it.</p>}</div>
  </section>);
}
