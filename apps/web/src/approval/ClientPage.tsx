import { useEffect, useRef, useState } from "react";
import type { Agreement } from "./agreement";
import { answerLink, failed, readLink, when, type Answer } from "./links";

/** Drag to the end to agree. Enter or Space does the same, for people who cannot drag. */
function SlideYes({ onYes, busy }: { onYes: () => boolean; busy: boolean }) {
  const track = useRef<HTMLDivElement>(null), from = useRef<number | null>(null);
  const [x, setX] = useState(0);
  const span = () => (track.current?.clientWidth ?? 300) - 64;
  const end = () => { if (from.current === null) return; from.current = null; setX(x > span() * 0.85 && onYes() ? span() : 0); }; // back to the start unless the answer is really being sent
  useEffect(() => { if (!busy) setX(0); }, [busy]);
  return (<div className={"slide" + (busy ? " busy" : "")} ref={track}>
    <span aria-hidden="true">{busy ? "Saving your answer…" : "Slide to say yes"}</span>
    <button aria-label="Say yes to this agreement" disabled={busy} style={{ transform: `translateX(${x}px)`, transition: from.current === null ? "transform .25s" : "none" }}
      onPointerDown={e => { from.current = e.clientX - x; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={e => { if (from.current !== null) setX(Math.max(0, Math.min(span(), e.clientX - from.current))); }}
      onPointerUp={end} onPointerCancel={() => { from.current = null; setX(0); }}
      onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onYes(); } }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button>
  </div>);
}

/** What the client sees. It needs no account and shows only the agreement. */
export default function ClientPage({ token }: { token: string }) {
  const [a, setA] = useState<Answer | null | "loading" | { error: string }>("loading");
  const [name, setName] = useState(""), [note, setNote] = useState(""), [ask, setAsk] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const nameBox = useRef<HTMLInputElement>(null);
  const loadIt = () => { setA("loading"); void readLink(token).then(setA); };
  useEffect(() => { loadIt(); document.title = "Approve the agreement"; }, [token]); // eslint-disable-line react-hooks/exhaustive-deps
  /** Returns false when something is still missing and nothing was sent. */
  const send = (status: "yes" | "change"): boolean => {
    setErr("");
    if (name.trim().length < 2) { setErr("Type your name first."); nameBox.current?.focus(); return false; }
    if (status === "change" && note.trim().length < 3) { setErr("Write what you would like to change."); return false; }
    void post(status); return true;
  };
  const post = async (status: "yes" | "change") => {
    setBusy(true); const r = await answerLink(token, status, name, note); setBusy(false);
    if (failed(r)) return setErr(r.error);
    setA(r);
  };
  const plain = (title: string, text: string, retry = false) => <main className="cl"><div className="clc clp"><h1>{title}</h1><p>{text}</p>{retry && <button className="btn primary" onClick={loadIt}>Try again</button>}</div></main>;
  if (a === "loading") return <main className="cl"><div className="clc clp" role="status"><p>Opening the agreement…</p></div></main>;
  if (a === null) return plain("This link does not work", "It may be mistyped or too old. Ask the person who sent it for a new one.");
  if (failed(a)) return plain("Could not open the agreement", a.error === "off" ? "Approval links are not switched on yet." : a.error, true);
  if (a.status === "withdrawn" || !a.payload) return plain("This link was replaced", "The person who sent it has cancelled it or made a newer one. Ask them for the latest link.");
  const p: Agreement = a.payload, yes = a.status === "yes", who = p.from || "The sender";
  const n = p.confirmed.length + p.provides.length;
  return (<main className="cl"><article className={"clc" + (yes ? " ok" : "")}>
    {yes && <span className="stamp" aria-hidden="true">Approved</span>}
    <p className="clf">{who} sent you this to approve</p>
    <h1>{p.project}</h1>
    {(p.price || p.date) && <div className="clm">{p.price && <div><small>Price</small><b>{p.price}</b></div>}{p.date && <div><small>Ready by</small><b>{p.date}</b></div>}</div>}
    <h2 className="asec ok">What you will get <b>{n}</b></h2>
    <ul className="alines">{p.confirmed.map((t, i) => <li key={i}><span>{t}</span><i aria-hidden="true">✓</i></li>)}{p.provides.map((t, i) => <li key={"p" + i}><span>You provide: {t}</span><i aria-hidden="true">✓</i></li>)}</ul>
    {p.assumed.length > 0 && <><h2 className="asec am">Assumed, unless you say otherwise <b>{p.assumed.length}</b></h2><ul className="alines">{p.assumed.map((x, i) => <li key={i} className="as"><span>{x.label}<small>{x.text}</small></span></li>)}</ul></>}
    {p.open.length > 0 && <><h2 className="asec op">Still open <b>{p.open.length}</b></h2><ul className="alines">{p.open.map((x, i) => <li key={i} className="as"><span>{x.text}<small>{x.note}</small></span></li>)}</ul></>}
    {a.status !== "pending" ? <div className={"cld " + a.status} role="status">{yes ? <><span className="sign">{a.name}</span><b>You said yes on {when(a.answered_at)}</b><p>{who} can see your answer. You can close this page.</p></>
      : <><b>Your change request was sent</b><q>{a.note}</q><p>{who} will update the agreement and send you a new link.</p></>}</div>
    : <div className="cla">
      <label htmlFor="cn">Your name</label><input id="cn" ref={nameBox} value={name} maxLength={80} autoComplete="name" onChange={e => setName(e.target.value)} placeholder="Type your full name" />
      {ask ? <><label htmlFor="cx">What should change?</label><textarea id="cx" rows={4} maxLength={1000} value={note} onChange={e => setNote(e.target.value)} autoFocus placeholder="For example: I also need a gallery page" /></> : null}
      {err && <p className="ferr" role="alert">{err}</p>}
      {ask ? <div className="clb"><button className="btn primary" disabled={busy} onClick={() => send("change")}>{busy ? "Sending…" : "Send my change"}</button><button className="btn ghost" disabled={busy} onClick={() => { setAsk(false); setErr(""); }}>Back</button></div>
        : <><SlideYes busy={busy} onYes={() => send("yes")} /><button className="link" onClick={() => { setAsk(true); setErr(""); }}>Ask for a change</button></>}
    </div>}
  </article><p className="clfoot">Made with BriefReady</p></main>);
}
