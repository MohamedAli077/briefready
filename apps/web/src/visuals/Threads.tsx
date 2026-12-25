import { useLayoutEffect, useRef, useState } from "react";
import { fullText, isConflict, thing } from "../details";
import { segments } from "../questions";
import type { Requirement } from "../types";
import { phraseColors, tight } from "../colors";
import { still } from "../motion";

interface Line { id: string; d: string; x: number; y: number; cls: string }
const NAME: Record<string, string> = { objective: "What we build", feature: "Includes", deliverable: "Delivers", design: "Style", date: "Delivery", constraint: "Limit", decision: "Decision", responsibility: "Who does it" };
function row(r: Requirement): [string, string] {
  const m = fullText(r).match(/^([^:]{2,40}):\s*(.+)$/);
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
  if (r.status === "Missing") return [r.text, ""];
  if (m?.[1] === "Client responsibility") return ["They will send", cap(thing(m[2]))];
  return m ? [m[1] === "Project objective" ? "What we build" : m[1], cap(m[2])] : [NAME[r.category] ?? "Includes", cap(r.text)];
}

/** Who said it. The client's own words and everything else must never look the same. */
export const origin = (r: Requirement): string => (r.status === "Missing" ? "Nobody has said this yet" : r.source === "user_added" ? "You added this" : !r.evidence ? "Not in the client’s words" : (r.source === "client_clarification" ? "From the client’s answer" : "The client said this") + (r.doubt ? ", but check the meaning" : r.ai ? ", found by the AI" : ""));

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
        const y1 = (m ? m.bottom + 1.5 : b.top + b.height / 2) - o.top, xe = b.right - o.left, x1 = m ? m.right - o.left - 1 : xe, x2 = line.left - o.left - 12, y2 = line.top - o.top + 24, k = (x2 - xe) * 0.5;
        out.push({ id: r.id, d: `M${x1} ${y1}H${xe}C${xe + k} ${y1} ${x2 - k} ${y2} ${x2} ${y2}`, x: x2, y: y2, cls: r.status === "Confirmed" ? "ok" : "mid" });
      }
      setLines(out);
    };
    draw();
    const ro = new ResizeObserver(draw); ro.observe(el);
    void document.fonts?.ready.then(draw);
    return () => ro.disconnect();
  }, [full, reqs]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Opens a line. On a phone the lines are below the message, so the page goes there. */
  const open = (id: string) => { const on = active === id ? null : id; setActive(on); if (on && !lines.length) setTimeout(() => box.current?.querySelector(`[data-row="${CSS.escape(id)}"]`)?.scrollIntoView({ block: "center", behavior: still() ? "auto" : "smooth" }), 30); };
  const words = (s: { start: number; end: number }) => {
    const ms = reqs.filter(r => r.status !== "Missing" && r.start !== undefined && r.start >= s.start && r.end! <= s.end).sort((a, b) => a.start! - b.start! || b.end! - a.end!);
    const ids = (r: Requirement) => ms.filter(x => x.start! >= r.start! && x.end! <= r.end!).map(x => x.id);
    const out: JSX.Element[] = []; let pos = s.start;
    for (const r of ms) {
      if (r.start! < pos) continue;
      const [from, to] = tight(full, r.start!, r.end!), said = full.slice(from, to), cut = said.search(/\S+$/), mine = ids(r);
      out.push(<span key={"t" + pos}>{full.slice(pos, from)}</span>);
      out.push(<mark key={r.id} data-mark={mine.join(" ")} style={tone(r.id)} className={(r.status === "Confirmed" ? "ok" : "mid") + (hot && mine.includes(hot) ? " hot" : "")} title={origin(r)} onMouseEnter={() => setHover(r.id)} onMouseLeave={() => setHover(null)} onClick={() => open(r.id)}>{said.slice(0, cut)}<span className="tbn">{said.slice(cut)}<sup>{mine.map(x => num.get(x)).filter(Boolean).join(", ")}</sup></span></mark>);
      pos = to;
    }
    out.push(<span key="end">{full.slice(pos, s.end)}</span>);
    return out;
  };
  const when = (r: Requirement) => segs.find(s => r.start !== undefined && r.start >= s.start && r.start < s.end)?.label;
  return (<div className={"threads" + (hot ? " has" : "")} ref={box}>
    <section className="tchat" aria-label="Client messages"><b>{who === "the client" ? "The client" : who}</b>
      {segs.map((s, i) => <div key={i} className="tb" data-seg={i}><div>{words(s)}</div>{s.label && <small>{s.label}</small>}</div>)}</section>
    <section className="tsheet" aria-label="Agreement lines"><h2>Scope agreement</h2><p>Same number, same words. {lines.length ? "Point at a line to follow it." : "Tap a line to see the words behind it."}</p>
      <ul className="tkey" aria-label="What the lines mean"><li className="ok">Clear</li>{rows.some(r => r.status === "Unclear") && <li className="mid">Vague</li>}{rows.some(r => r.status !== "Missing" && !r.evidence) && <li className="own">Not from the client</li>}{rows.some(r => r.status === "Missing") && <li className="nil">Nobody has said</li>}</ul>
      {rows.map(r => { const [k, v] = row(r); const miss = r.status === "Missing", lit = hot === r.id, own = !miss && !r.evidence; return (
        <div key={r.id} data-row={r.id} style={tone(r.id)} className={"tr " + (miss ? "bad" : r.status === "Confirmed" ? "ok" : "mid") + (own ? " own" : "") + (lit ? " hot" : "")} onMouseEnter={() => setHover(r.id)} onMouseLeave={() => setHover(null)}>
          <button className="trb" aria-expanded={active === r.id} onFocus={e => { if (e.currentTarget.matches(":focus-visible")) setHover(r.id); }} onBlur={() => setHover(null)} onClick={() => setActive(active === r.id ? null : r.id)}><span>{num.has(r.id) && <i className="nm">{num.get(r.id)}</i>}{k}{own && <small>{r.source === "user_added" ? "added by you" : "not in their words"}</small>}</span><b>{miss ? "nobody has said" : isConflict(r) ? "two answers" : r.status === "Unclear" ? `${v} (vague)` : v}</b></button>
          {active === r.id && <div className="trd">{!miss && <em className={"tsrc" + (own ? " own" : r.doubt ? " am" : "")}>{origin(r)}</em>}{r.evidence && <><q>{r.evidence.trim()}</q>{when(r) && <small>{when(r)}</small>}</>}
            {r.why && (r.status !== "Confirmed" || /earlier/i.test(r.why)) && <span>{r.why}</span>}
            {r.status !== "Confirmed" && <button className={"rbtn " + (asked(r) ? "in" : "p")} onClick={() => ask(r)}>{asked(r) ? "✓ In questions" : "+ Ask the client"}</button>}</div>}
        </div>); })}
    </section>
    <svg aria-hidden="true">{lines.map((l, i) => <g key={l.id} className={l.cls + (hot === l.id ? " hot" : "")} style={{ ["--i" as string]: i, ...tone(l.id) }}><path pathLength={1} d={l.d} /><circle cx={l.x} cy={l.y} r={hot === l.id ? 6 : 4} /></g>)}</svg>
  </div>);
}
