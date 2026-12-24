import { useLayoutEffect, useRef, useState } from "react";
import { fullText, isConflict } from "../details";
import { segments } from "../questions";
import type { Requirement } from "../types";
import { phraseColors } from "../colors";

interface Line { id: string; d: string; x: number; y: number; cls: string }
const NAME: Record<string, string> = { objective: "What we build", feature: "Includes", deliverable: "Delivers", design: "Style", date: "Delivery", constraint: "Limit", decision: "Decision", responsibility: "Who does it" };
function row(r: Requirement): [string, string] {
  const m = fullText(r).match(/^([^:]{2,40}):\s*(.+)$/);
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  if (r.status === "Missing") return [r.text, ""];
  return m ? [m[1] === "Project objective" ? "What we build" : m[1], cap(m[2])] : [NAME[r.category] ?? "Includes", cap(r.text)];
}

/** Step 1, second view: the agreement on the right, with a thread from every line back to the client's words. */
export default function Threads({ full, originalLength, sep, spans, who, reqs, active, setActive, asked, ask }: {
  full: string; originalLength: number; sep: string; spans?: { start: number; end: number; msg: { date: string; time: string } }[]; who: string;
  reqs: Requirement[]; active: string | null; setActive: (id: string | null) => void; asked: (r: Requirement) => boolean; ask: (r: Requirement) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [lines, setLines] = useState<Line[]>([]);
  const [hover, setHover] = useState<string | null>(null);
  const segs = segments(full, originalLength, sep, spans);
  const order = (r: Requirement) => (r.status === "Missing" ? 2e9 : r.start ?? 1e9);
  const rows = [...reqs].sort((a, b) => order(a) - order(b));
  const hot = hover ?? active;
  /** The same small number sits on a phrase and on the line it became. */
  const num = new Map(rows.filter(r => r.start !== undefined && r.status !== "Missing").map((r, i) => [r.id, i + 1]));
  const hue = phraseColors(reqs), tone = (id: string) => ({ ["--h" as string]: hue.get(id) });
  useLayoutEffect(() => {
    const el = box.current; if (!el) return;
    const draw = () => {
      const o = el.getBoundingClientRect(), out: Line[] = [];
      if (getComputedStyle(el).getPropertyValue("--threads").trim() === "off") return setLines([]);
      for (const r of rows) {
        if (r.start === undefined || r.status === "Missing") continue;
        const line = el.querySelector(`[data-row="${CSS.escape(r.id)}"]`)?.getBoundingClientRect(); if (!line) continue;
        // The exact words when they are marked, otherwise the message that holds them.
        const mark = el.querySelector(`[data-mark~="${CSS.escape(r.id)}"]`);
        const bub = mark?.closest(".tb") ?? el.querySelector(`[data-seg="${segs.findIndex(s => r.start! >= s.start && r.start! < s.end)}"]`); if (!bub) continue;
        const rects = mark?.getClientRects(), m = rects?.length ? rects[rects.length - 1] : null, b = bub.getBoundingClientRect();
        const y1 = (m ? m.bottom - 1 : b.top + b.height / 2) - o.top, xe = b.right - o.left, x1 = m ? m.right - o.left - 1 : xe, x2 = line.left - o.left - 12, y2 = line.top - o.top + 24, k = (x2 - xe) * 0.5;
        out.push({ id: r.id, d: `M${x1} ${y1}H${xe}C${xe + k} ${y1} ${x2 - k} ${y2} ${x2} ${y2}`, x: x2, y: y2, cls: r.status === "Confirmed" ? "ok" : "mid" });
      }
      setLines(out);
    };
    draw();
    const ro = new ResizeObserver(draw); ro.observe(el);
    void document.fonts?.ready.then(draw);
    return () => ro.disconnect();
  }, [full, reqs]); // eslint-disable-line react-hooks/exhaustive-deps
  const words = (s: { start: number; end: number }) => {
    const ms = reqs.filter(r => r.status !== "Missing" && r.start !== undefined && r.start >= s.start && r.end! <= s.end).sort((a, b) => a.start! - b.start! || b.end! - a.end!);
    const out: JSX.Element[] = []; let pos = s.start;
    for (const r of ms) {
      if (r.start! < pos) continue;
      out.push(<span key={"t" + pos}>{full.slice(pos, r.start)}</span>);
      const ids = ms.filter(x => x.start! >= r.start! && x.end! <= r.end!).map(x => x.id);
      out.push(<mark key={r.id} data-mark={ids.join(" ")} style={tone(r.id)} className={(r.status === "Confirmed" ? "ok" : "mid") + (hot && ids.includes(hot) ? " hot" : "")} onMouseEnter={() => setHover(r.id)} onMouseLeave={() => setHover(null)} onClick={() => setActive(active === r.id ? null : r.id)}>{full.slice(r.start, r.end)}<sup>{ids.map(x => num.get(x)).filter(Boolean).join(", ")}</sup></mark>);
      pos = r.end!;
    }
    out.push(<span key="end">{full.slice(pos, s.end)}</span>);
    return out;
  };
  const when = (r: Requirement) => segs.find(s => r.start !== undefined && r.start >= s.start && r.start < s.end)?.label;
  return (<div className={"threads" + (hot ? " has" : "")} ref={box}>
    <section className="tchat" aria-label="Client messages"><b>{who === "the client" ? "The client" : who}</b>
      {segs.map((s, i) => <div key={i} className="tb" data-seg={i}><div>{words(s)}</div>{s.label && <small>{s.label}</small>}</div>)}</section>
    <section className="tsheet" aria-label="Agreement lines"><h2>Scope agreement</h2><p>Same number, same words. Point at a line to follow it.</p>
      {rows.map(r => { const [k, v] = row(r); const miss = r.status === "Missing", open = hot === r.id; return (
        <div key={r.id} data-row={r.id} style={tone(r.id)} className={"tr " + (miss ? "bad" : r.status === "Confirmed" ? "ok" : "mid") + (open ? " hot" : "")} onMouseEnter={() => setHover(r.id)} onMouseLeave={() => setHover(null)}>
          <button className="trb" aria-expanded={active === r.id} onClick={() => setActive(active === r.id ? null : r.id)}><span>{num.has(r.id) && <i className="nm">{num.get(r.id)}</i>}{k}</span><b>{miss ? "nobody has said" : isConflict(r) ? "two answers" : r.status === "Unclear" ? `${v} (vague)` : v}</b></button>
          {active === r.id && <div className="trd">{r.evidence ? <><q>{r.evidence.trim()}</q>{when(r) && <small>{when(r)}</small>}</> : miss ? null : <span>You added this. It is not in the client’s messages.</span>}
            {r.why && (r.status !== "Confirmed" || /earlier/i.test(r.why)) && <span>{r.why}</span>}
            {r.status !== "Confirmed" && <button className={"rbtn " + (asked(r) ? "in" : "p")} onClick={() => ask(r)}>{asked(r) ? "✓ In questions" : "+ Ask the client"}</button>}</div>}
        </div>); })}
    </section>
    <svg aria-hidden="true">{lines.map((l, i) => <g key={l.id} className={l.cls + (hot === l.id ? " hot" : "")} style={{ ["--i" as string]: i, ...tone(l.id) }}><path pathLength={1} d={l.d} /><circle cx={l.x} cy={l.y} r={hot === l.id ? 6 : 4} /></g>)}</svg>
  </div>);
}
