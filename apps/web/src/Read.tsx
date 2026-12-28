import { useEffect, useRef, useState } from "react";
import type { Question, Requirement, Status } from "./types";
import type { checkEvidence } from "./evidence";
import { segments } from "./questions";
import { fullText, isConflict, STATUS_WORD, thing } from "./details";
import { signature, type Correction } from "./merge";
import { Dots } from "./icons";
import { phraseColors, tight } from "./colors";
import { agreementOf } from "./approval/agreement";
import { dateIn } from "./lang";

type Check = ReturnType<typeof checkEvidence>;
const CHIP: Record<Status, [string, string]> = { Unclear: [STATUS_WORD.Unclear, "c-v"], Missing: [STATUS_WORD.Missing, "c-m"], Confirmed: [STATUS_WORD.Confirmed, "c-c"] };
/** How a decision is written once the user types its answer. */
const LABEL: Record<string, string> = { budget: "Budget", deadline: "Delivery date", pages: "Pages", design: "Design" };
/** The label already says "Missing", so this stock reason would only repeat it. */
const NOT_SAID = "The request does not settle this decision.";
const rank = (r: Requirement) => (isConflict(r) ? 0 : r.status === "Unclear" ? 1 : 2);
const hintFor = (r: Requirement) => (r.weightKey === "budget" ? "e.g. ₹40,000" : r.weightKey === "deadline" ? "e.g. 20 January 2027" : r.weightKey === "pages" ? "e.g. Home, Shop, Contact" : "Type what was decided");

/** One message bubble with the item highlights that fall inside it. */
function Bubble({ text, base, reqs, active, onPick }: { text: string; base: number; reqs: Requirement[]; active: string | null; onPick: (id: string) => void }) {
  const end = base + text.length;
  const marks = reqs.filter(r => r.start !== undefined && r.end !== undefined && r.start >= base && r.end <= end).sort((a, b) => a.start! - b.start!);
  const parts: JSX.Element[] = [], hue = phraseColors(reqs); let pos = 0;
  for (const m of marks) {
    const [s, e] = tight(text, m.start! - base, m.end! - base);
    if (s < pos) continue;
    if (s > pos) parts.push(<span key={"t" + pos}>{text.slice(pos, s)}</span>);
    parts.push(<mark key={m.id} className={`hl ${m.status.toLowerCase()}${active === m.id ? " on" : ""}`} style={{ ["--h" as string]: hue.get(m.id) }} tabIndex={0} title={`${CHIP[m.status][0]}: ${m.text}`} onClick={() => onPick(m.id)} onKeyDown={ev => ev.key === "Enter" && onPick(m.id)}>{text.slice(s, e)}</mark>);
    pos = e;
  }
  if (pos < text.length) parts.push(<span key="end">{text.slice(pos)}</span>);
  return <>{parts}</>;
}

export default function ReadView({ full, originalLength, sep, chatSpans, who, reqs, edit: change, fixes, applyFixes, locked, active, setActive, checks, allQs, qGone, inQuestions, toggleQ, skipQ, questions, onAsk, onAgreement, view }: {
  /** The small tab that is open. */ view: "open" | "agreed" | "message";
  full: string; originalLength: number; sep: string; chatSpans?: { start: number; end: number; msg: { date: string; time: string } }[]; who: string;
  reqs: Requirement[]; edit: (label: string, f: (r: Requirement[]) => Requirement[], gone?: string) => void; locked: boolean; fixes: Correction[]; applyFixes: () => void; active: string | null; setActive: (id: string | null) => void;
  checks: Record<string, Check>; allQs: Question[]; qGone: Set<string>; inQuestions: (r: Requirement) => boolean; toggleQ: (r: Requirement) => void; skipQ: (r: Requirement) => void; questions: number; onAsk: () => void; onAgreement: () => void;
}) {
  const [edit, setEdit] = useState<string | null>(null);
  // Points that arrive or change while the list is open are lit up for a moment, so the eye finds them.
  const keyOf = (r: Requirement) => r.status + "|" + r.text, known = useRef(new Set(reqs.map(keyOf))), [, again] = useState(0);
  useEffect(() => { if (reqs.every(r => known.current.has(keyOf(r)))) return; const t = setTimeout(() => { known.current = new Set(reqs.map(keyOf)); again(n => n + 1); }, 1600); return () => clearTimeout(t); }, [reqs]);
  const [answer, setAnswer] = useState<string | null>(null);
  const segs = segments(full, originalLength, sep, chatSpans);
  const open = reqs.filter(r => r.status !== "Confirmed"), clear = reqs.filter(r => r.status === "Confirmed");
  const todo = [...open].sort((a, b) => rank(a) - rank(b));
  const { price, budget, date } = agreementOf(reqs, "", "", "");
  const name = (r: Requirement) => /^Client responsibility:/i.test(fullText(r)) ? "Client provides: " + thing(fullText(r).replace(/^Client responsibility:\s*/i, "")) : r.weightKey === "deadline" && /^Delivery date: /.test(r.text) ? "Delivery date: " + (dateIn(r.text.slice(15), "en") ?? r.text.slice(15)) : fullText(r).replace(/^(?:Project objective|Client responsibility):\s*/i, "").replace(/^Excluded: /, "Not included: ").replace(/^\w/, c => c.toUpperCase());
  const upd = (id: string, p: Partial<Requirement>, label: string) => change(label, rs => rs.map(r => (r.id === id ? { ...r, ...p, manual: r.manual ?? signature(r) } : r)));
  const settle = (r: Requirement, v: string) => {
    setAnswer(null); if (!v.trim()) return;
    const label = LABEL[r.weightKey ?? ""] ?? r.text.replace(/^(?:Vague wording|Deadline wording):\s*/i, "").replace(/[:“”"]/g, "").trim();
    // Other open findings about the same decision (a vague word, a conflict) are settled by the same answer.
    const text = `${label}: ${v.trim()}`, why = "You added this answer.";
    change("Added the answer", rs => rs.filter(x => x.id === r.id || !(r.weightKey && r.weightKey !== "design" && x.weightKey === r.weightKey)).map(x => (x.id === r.id ? { ...x, text, why, status: "Confirmed" as Status, evidence: undefined, start: undefined, end: undefined, source: "user_added" as const, manual: x.manual ?? signature(x) } : x)));
  };
  const pick = (id: string) => {
    const r = reqs.find(x => x.id === id); if (!r) return;
    setActive(id);
    setTimeout(() => document.getElementById("f-" + id)?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 60);
  };
  const skipped = (r: Requirement) => !inQuestions(r) && allQs.some(q => q.reqId === r.id || q.id === "Q-" + r.weightKey) && [...qGone].some(g => g === "Q-" + r.weightKey || g === "X-" + r.id);
  const row = (r: Requirement) => { const c = checks[r.id], asked = inQuestions(r), on = active === r.id || answer === r.id || edit === r.id;
    const word = isConflict(r) ? "Two answers" : r.doubt && r.status === "Unclear" ? "Check this" : r.status === "Confirmed" ? "" : r.status === "Missing" && asked ? "Ask" : CHIP[r.status][0];
    return (
          <div key={r.id} id={"f-" + r.id} className={"rf" + (on ? " on" : "") + (known.current.has(keyOf(r)) ? "" : " isnew")}>
            <div className="rfh">
              {edit === r.id ? <input autoFocus className="edit" aria-label="Name of this point" defaultValue={r.text} onClick={e => e.stopPropagation()} onBlur={e => { const v = e.target.value.trim(); if (v && v !== r.text) upd(r.id, { text: v }, "Renamed"); setEdit(null); }} onKeyDown={e => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") { e.currentTarget.value = r.text; setEdit(null); } }} />
                : <button className="rfn" aria-expanded={on} onClick={() => setActive(on ? null : r.id)}><b>{name(r)}</b>{word && <span className={word === "Ask" ? "toask" : word === "Missing" || word === "Agreed" ? "" : "am"}>{word}</span>}</button>}
            </div>
            {on && <>
            {r.evidence ? <div className="rq">“{r.evidence.trim()}”{c?.support === "ok" && <i title="Found word for word in the message">✓</i>}</div> : r.why !== NOT_SAID && <p className="rwhy">{r.why}</p>}
            {r.evidence && r.status !== "Confirmed" && <p className="rwhy">{r.why}</p>}
            {c && c.support !== "n/a" && c.support !== "ok" && <p className={"ev " + c.support}>{c.notes.join(" ")}</p>}
            {answer === r.id && <form className="ansf" onClick={e => e.stopPropagation()} onSubmit={e => { e.preventDefault(); settle(r, new FormData(e.currentTarget).get("v") as string); }}>
              <input name="v" autoFocus placeholder={hintFor(r)} aria-label={"Answer for " + r.text} onKeyDown={e => { if (e.key === "Escape") setAnswer(null); }} /><button className="rbtn p">Save</button><button type="button" className="rbtn" onClick={() => setAnswer(null)}>Cancel</button></form>}
            <div className="racts" onClick={e => e.stopPropagation()}>
              {r.status !== "Confirmed" ? <>
                {!asked ? <button className="rbtn" onClick={() => toggleQ(r)}>Add to questions</button> : answer !== r.id && <button className="rbtn" onClick={() => setAnswer(r.id)}>I know the answer</button>}
                <span className="rnote">{asked ? "In your questions" : r.status === "Missing" && skipped(r) ? "Won’t be asked" : ""}</span>
              </> : <button className="rbtn" onClick={() => upd(r.id, { status: "Unclear" }, "Marked as vague")}>Mark as vague</button>}
              <details className="exp more"><summary aria-label={"More options for " + r.text}><Dots /></summary>
                <div className="menu" onClick={e => e.currentTarget.parentElement?.removeAttribute("open")}>
                  {r.status !== "Confirmed" && !asked && <button onClick={() => setAnswer(r.id)}>I know the answer</button>}
                  {r.status !== "Confirmed" && (asked || (r.status === "Missing" && !skipped(r))) && <button title="Leaves this out of the questions. It stays listed as open." onClick={() => (r.status === "Missing" ? skipQ(r) : toggleQ(r))}>Don’t ask this</button>}
                  <button onClick={() => setEdit(r.id)}>Rename</button>
                  {r.status === "Unclear" && !isConflict(r) && !/wording:/i.test(r.text) && <button onClick={() => upd(r.id, { status: "Confirmed" }, "Marked as clear")}>Clear as written</button>}
                  {r.status !== "Missing" && <button onClick={() => upd(r.id, { status: "Missing" }, "Marked as missing")}>Mark as missing</button>}
                  <button className="danger" onClick={() => change("Removed a point", rs => rs.filter(x => x.id !== r.id), signature(r))}>Remove</button>
                </div></details>
            </div>
            </>}
          </div>); };
  const picked = reqs.find(r => r.id === active);
  if (view === "message") return (<div className="rd two">
    <section className="rthread" aria-label="Client messages">
      <div className="rth"><b>{chatSpans?.length ? "WhatsApp chat" : "Message"}</b><span>{segs.length} message{segs.length === 1 ? "" : "s"}</span></div>
      {segs.map((s, i) => <div key={i} className={"rb" + (s.reply ? " rep" : "")} style={{ ["--i" as string]: i }}>
        <Bubble text={full.slice(s.start, s.end)} base={s.start} reqs={reqs} active={active} onPick={pick} />
        {s.label && <small>{s.label}</small>}</div>)}
    </section>
    <aside className="rside" aria-live="polite">
      {picked ? <><h2 className="rph">This means</h2>{row(picked)}</> : <><h2 className="rph">Click a coloured phrase</h2><p className="rsub">You will see what BriefReady understood from it.</p>
        <p className="key"><mark className="hl confirmed">Solid line</mark> is clear.</p><p className="key"><mark className="hl unclear">Dashed line</mark> is vague, so ask about it.</p></>}
    </aside>
  </div>);
  return (<div className="rd">
    <section className="rpanel" aria-label="Findings">
      {fixes.length > 0 && <details className="fixes"><summary><b>{fixes.length} correction{fixes.length === 1 ? "" : "s"} available</b> This analysis was saved by an older version.</summary>
        <ul>{fixes.map((c, i) => <li key={i}>{c.kind === "add" ? <><span className={"chip " + CHIP[c.after!.status][1]}>Add</span> <span>{fullText(c.after!)} <small>{c.after!.status === "Missing" ? "not listed as missing yet" : STATUS_WORD[c.after!.status].toLowerCase()}</small></span></>
          : c.kind === "clear" ? <><span className="chip c-c">Clear</span> <span>{fullText(c.after!)} <small>was vague</small></span></>
          : <><span className="chip c-c">Settled</span> <span>{c.before!.text} <small>already answered</small></span></>}</li>)}</ul>
        <p>{locked ? "Your approved version stays exactly as the client approved it. " : ""}Your own answers and questions are kept, and you can undo this.</p>
        <button className="rbtn p" onClick={applyFixes}>Apply corrections</button></details>}
      {locked && <p className="lockn">This scope is approved. Edits here do not change the approved version until the client says yes again.</p>}
      {view === "open" ? <>
        <h2 className="rph">{open.length ? `${open.length} point${open.length === 1 ? "" : "s"} still open` : "Nothing left to ask"}</h2>
        <p className="rsub">{open.length ? `Choose one if you already know the answer.${questions > 0 && questions < open.length ? ` ${questions === 1 ? "One question covers" : `${questions} questions cover`} them all, because some points are asked together.` : ""}` : "Every point is clear. Get the client’s yes next."}</p>
        {todo.map(row)}
        <button className="radd" onClick={() => { const id = "U" + Date.now().toString(36); change("Added a point", rs => [...rs, { id, category: "decision", text: "New point", status: "Missing", why: "Added by you.", source: "user_added", manual: "|new point " + id }]); setActive(id); setEdit(id); }}>Add a point</button>
        <div className="rbar">{questions > 0 ? <button className="btn primary" onClick={onAsk}>Next: ask {questions} question{questions === 1 ? "" : "s"}</button> : <button className="btn primary" onClick={onAgreement}>Next: get approval</button>}</div>
      </> : <>
        <h2 className="rph">Clear from the message</h2>
        <dl className="rpd"><div><dt>{price || !budget ? "Price" : "Client’s budget"}</dt><dd className={price || budget ? "" : "no"}>{price || budget || "Not settled"}</dd></div><div><dt>Ready by</dt><dd className={date ? "" : "no"}>{date || "Not settled"}</dd></div></dl>
        {clear.length ? clear.map(row) : <p className="rsub">Nothing is clear yet.</p>}
        <div className="rpf"><button className="rbtn" onClick={onAgreement}>See the full agreement</button></div>
      </>}
    </section>
  </div>);
}
