import { fit } from "./details";
import { useState } from "react";
import Tabs from "./Tabs";
import type { Question, Requirement } from "./types";

/** Grows a question box to fit its text so long questions are never cut off. */

/** Step 2: pick and edit the questions, add your own, and send a ready-made message. */
export default function AskView({ allQs, qGone, setQGone, qEdits, setQEdits, addOwn, removeOwn, msg, setMsg, resetMsg, edited, who, share, link, waiting, onApproval, part, setPart, isStandard, kind, unasked, askAll, top }: {
  top: React.ReactNode; /** A link is with the client now. */ waiting: boolean; onApproval: () => void;
  isStandard: (q: Question) => boolean; kind: string; unasked: Requirement[]; askAll: () => void;
  allQs: Question[]; qGone: Set<string>; setQGone: (f: (s: Set<string>) => Set<string>) => void;
  qEdits: Record<string, string>; setQEdits: (f: (s: Record<string, string>) => Record<string, string>) => void;
  addOwn: (text: string) => void; removeOwn: (id: string) => void;
  msg: string; setMsg: (s: string) => void; resetMsg: () => void; edited: boolean; who: string; share: JSX.Element; link: JSX.Element;
  part: "pick" | "own" | "send" | "reply"; setPart: (p: "pick" | "own" | "send" | "reply") => void;
}) {
  const [own, setOwn] = useState("");
  const sel = allQs.filter(q => !qGone.has(q.id)).length;
  const toggle = (id: string) => setQGone(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const mine = allQs.filter(q => q.id.startsWith("O-"));
  const standard = allQs.filter(isStandard);
  const groups: [string, string, Question[]][] = [
    ["About the open points", "", allQs.filter(q => !q.id.startsWith("O-") && !isStandard(q))],
    [`Standard for ${/^[aeiou]/i.test(kind) ? "an" : "a"} ${kind.toLowerCase()} project`, "Not in the open points in step 1. Untick any you don’t need.", standard],
    ["Added by you", "", mine],
  ];
  const row = (q: Question) => { const on = !qGone.has(q.id); return (
          <li key={q.id} id={"q-" + q.id} className={on ? "" : "off"}>
            <input type="checkbox" checked={on} onChange={() => toggle(q.id)} aria-label={(on ? "Don't ask: " : "Ask: ") + q.text} />
            <textarea className="aqt" rows={1} ref={fit} value={qEdits[q.id] ?? q.text} onChange={e => setQEdits(s => ({ ...s, [q.id]: e.target.value }))} aria-label="Question text" />
            {q.impact && <span className={"chip " + (q.impact === "High" ? "c-m" : q.impact === "Medium" ? "c-v" : "c-c")} title="How much the answer can change the quote">{q.impact}</span>}
            {q.id.startsWith("O-") && <button className="x" aria-label="Delete question" onClick={() => removeOwn(q.id)}>×</button>}
          </li>); };
  return (<>
    <Tabs label="Ask" on={part} pick={setPart} items={[["pick", "Choose questions", sel], ["own", "Add your own", mine.length || undefined], ["send", "Send"], ["reply", "Client’s reply"]]} />
    {part === "pick" && top}
    {(part === "pick" || part === "own") && <section className="apanel">
      {part === "pick" ? <>
        {allQs.length === 0 && <p className="rempty">No open questions. Every key decision has an answer.</p>}
        {groups.map(([title, hint, qs]) => qs.length > 0 && <section key={title}>
          <h3 className="aqh">{title} <b>{qs.length}</b>{hint && <small>{hint}</small>}</h3>
          <ul className="aq">{qs.map(row)}</ul></section>)}
        {unasked.length > 0 && <div className="aunq"><p><b>{unasked.length} open point{unasked.length === 1 ? " has" : "s have"} no question yet:</b> {unasked.map(r => r.text).join(", ")}</p><button className="rbtn" onClick={askAll}>Ask about {unasked.length === 1 ? "it" : "them"}</button></div>}
      </> : <div className="aown">
        <p className="hint">Anything else you want to ask {who}? It goes into the same message.</p>
        <form onSubmit={e => { e.preventDefault(); if (own.trim().length > 3) { addOwn(own.trim()); setOwn(""); } }}>
          <input value={own} onChange={e => setOwn(e.target.value)} placeholder="e.g. Do you already have a logo I can use?" aria-label="Your question" />
          <button className="rbtn p" disabled={own.trim().length < 4}>Add</button>
        </form>
        {mine.length > 0 && <ul className="aq">{mine.map(q => <li key={q.id}><input type="checkbox" checked={!qGone.has(q.id)} onChange={() => toggle(q.id)} aria-label="Include" /><span className="aqt">{qEdits[q.id] ?? q.text}</span><button className="x" aria-label="Delete question" onClick={() => removeOwn(q.id)}>×</button></li>)}</ul>}
      </div>}
      <div className="rbar">{allQs.length ? <button className="btn primary" disabled={!sel} onClick={() => setPart("send")}>Next: send {sel} question{sel === 1 ? "" : "s"}</button> : <button className="btn primary" onClick={onApproval}>Continue to approval</button>}</div>
    </section>}
    {part === "send" && !sel && !edited && <>{waiting && link}<section className="apanel nosend" role="status"><h2 className="rph">{allQs.length ? "No question is ticked" : "Everything is clear"}</h2><p className="rsub">{allQs.length ? `Tick what you want to ask ${who} first.` : "There are no open questions to send."}</p>
      <div className="nsb">{allQs.length ? <button className="btn primary" onClick={() => setPart("pick")}>Choose questions</button> : <button className="btn primary" onClick={onApproval}>Continue to approval</button>}<button className="rbtn" onClick={() => setPart("own")}>Add a question</button></div></section></>}
    {part === "send" && (sel > 0 || edited) && <>{link}<h2 className="rph orm">Or send the questions as a message</h2><section className="apreview">
      <div className="rth"><b>Message to {who}</b>{edited ? <button className="link" onClick={resetMsg}>Reset</button> : <span>You can edit it</span>}</div>
      <textarea className="abub" value={msg} onChange={e => setMsg(e.target.value)} aria-label="Message to send" />
      {share}
      <button className="areply" onClick={() => setPart("reply")}><b>Got {who}’s answer?</b><span>Paste it here next.</span></button>
    </section></>}
  </>);
}
