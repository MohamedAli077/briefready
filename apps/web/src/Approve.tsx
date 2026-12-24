import Tabs from "./Tabs";
import { useMemo, useState } from "react";
import type { Requirement } from "./types";
import { agreementOf } from "./approval/agreement";
import { isConflict } from "./details";

type Part = "card" | "send" | "brief" | "list";
/** Step 3: one agreement card the client says YES to, then the scope is locked. */
export default function Approve({ reqs, who, project, kind, yourName, setYourName, signedAt, onLock, onUnlock, msg, setMsg, resetMsg, edited, share, onPrint, briefView, checklist, drifted, onAsk, onProof, signedBy, link, part, setPart }: {
  part: Part; setPart: (p: Part) => void;
  signedBy?: string; link: JSX.Element;
  onProof: () => void;
  reqs: Requirement[]; who: string; project: string; kind: string; yourName: string; setYourName: (s: string) => void;
  signedAt?: string; onLock: () => void; onUnlock: () => void; msg: string; setMsg: (s: string) => void; resetMsg: () => void; edited: boolean;
  share: JSX.Element; onPrint: () => void; briefView: JSX.Element; checklist: JSX.Element | null; drifted: boolean; onAsk: () => void;
}) {
  const [showMsg, setShowMsg] = useState(false);
  const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  const Who = cap(who);
  // The same content the client gets through an approval link, so the two can never differ.
  const a = useMemo(() => agreementOf(reqs, yourName, who, project), [reqs, yourName, who, project]);
  const conflicts = reqs.filter(isConflict), vague = reqs.filter(r => r.status === "Unclear" && !isConflict(r));
  const money = conflicts.some(r => r.weightKey === "budget");
  const today = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  // After the yes there is nothing to send, and before it there is nothing to deliver.
  const on: Part = (part === "send" && signedAt) || (part === "list" && !checklist) ? "card" : part;
  return (<div className="appr">
    <Tabs<Part> label="Approve" on={on} pick={setPart} items={[["card", "Agreement"], signedAt ? ["list", "Checklist"] : ["send", "Send for approval"], ["brief", "Full brief"]]} />
    {on === "card" && <>
    {/* what the client reads */}
    <article className={"agr" + (signedAt ? " ok" : "")}>
      {signedAt && <span className="stamp" aria-label="Approved">Approved</span>}
      <h2>Scope agreement</h2>
      <p className="ameta">{project}{project.toLowerCase().includes(kind.toLowerCase()) ? "" : " · " + kind} · prepared {today}</p>
      <button className="link wordslink" onClick={onProof}>See the client’s words behind each line</button>
      <h3 className="asec ok">Confirmed by {who} <b>{a.confirmed.length + a.provides.length}</b></h3>
      <ul className="alines">
        {a.confirmed.map((t, i) => <li key={i}><span>{t}</span><i aria-label="Agreed">✓</i></li>)}
        {a.provides.map((t, i) => <li key={"p" + i}><span>{who === "the client" ? "Client" : Who} provides: {t}</span><i aria-label="Agreed">✓</i></li>)}
        {a.confirmed.length + a.provides.length === 0 && <li className="as"><span>Nothing is confirmed yet. Ask the client first, in step 2.</span></li>}
      </ul>
      {a.assumed.length > 0 && <><h3 className="asec am">Assumed, unless {who} says otherwise <b>{a.assumed.length}</b></h3>
        <ul className="alines">{a.assumed.map((x, i) => <li key={i} className="as"><span>{x.label}<small>{x.text}</small></span></li>)}</ul></>}
      {a.open.length > 0 && <><h3 className="asec op">Still open <b>{a.open.length}</b></h3>
        <ul className="alines">{a.open.map((x, i) => <li key={i} className="as"><span>{x.text}<small>{x.note}</small></span></li>)}</ul></>}
      <div className="atot"><span>{a.price || <em className="tag op">{money ? "price: two amounts given" : "price to be agreed"}</em>}</span><span>{a.date ? `by ${a.date}` : <em className="tag op">date to be agreed</em>}</span></div>
      <div className="asign">
        <label className="sig"><input value={yourName} onChange={e => setYourName(e.target.value)} placeholder="Your name" aria-label="Your name on the agreement" /><span>Prepared by you</span></label>
        <div className="sig">{signedAt ? <><b className="g">{signedBy ?? Who}</b><span>Said YES{signedBy ? " through the link" : ""} · {signedAt}</span></> : <><b className="w">Waiting for {who}</b><span>Says yes through the link, WhatsApp or email</span></>}</div>
      </div>
    </article>
    {conflicts.length > 0 && !signedAt && <div className="conf" role="alert"><b>Settle this before you ask for approval</b><p>{conflicts.map(c => c.why).join(" ")}</p><button className="rbtn" onClick={onAsk}>Ask {who}</button></div>}
    {vague.length > 0 && !signedAt && <p className="awarn">{vague.length} point{vague.length > 1 ? "s are" : " is"} still vague and will be listed as open. You can still send it.</p>}
    {drifted && <p className="awarn" role="note">The project has changed since this approval. This card shows what {who} approved. Unlock it to send the new version.</p>}
    <div className="aacts">{signedAt ? <><button className="rbtn" onClick={onPrint}>Download PDF</button><button className="rbtn" onClick={onUnlock}>Unlock to edit</button></>
      : <><button className="btn primary" onClick={() => setPart("send")}>Next: send to {who}</button><button className="rbtn" onClick={onPrint}>Download PDF</button></>}</div>
    </>}
    {on === "send" && <>
      {link}
      <section className="amore"><h2 className="rph">Or send it as a message</h2>
        {share}
        <button className="link" onClick={() => setShowMsg(v => !v)}>{showMsg ? "Hide" : "Edit"} the message {who} receives</button>
        {showMsg && <div className="amsg"><textarea className="abub" value={msg} onChange={e => setMsg(e.target.value)} aria-label="Approval message" />{edited && <button className="link" onClick={resetMsg}>Reset message</button>}</div>}
      </section>
      <section className="amore"><h2 className="rph">Did {who} already say yes?</h2><button className="ayes" onClick={onLock}>{Who} said yes</button></section>
    </>}
    {on === "brief" && briefView}
    {on === "list" && checklist}
  </div>);
}
