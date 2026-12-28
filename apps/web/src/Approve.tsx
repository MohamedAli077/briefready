import Tabs from "./Tabs";
import { useMemo, useState, type ReactNode } from "react";
import type { Requirement } from "./types";
import type { Edits } from "./assume";
import { agreementOf, isLater, type Agreement } from "./approval/agreement";
import { Added, Agreed, Terms } from "./approval/Sections";
import { METHOD, type Deal, type Method } from "./deal/book";
import { HOW } from "./deal/After";
import { isConflict, thing } from "./details";

type Part = "card" | "send" | "brief" | "list";
/** Step 3: one agreement card the client says YES to, then the scope is locked. */
export default function Approve({ reqs, who, project, kind, yourName, setYourName, signedAt, onLock, onUnlock, onBack, msg, setMsg, resetMsg, edited, share, onPrint, briefView, checklist, drifted, onAsk, onProof, signedBy, link, part, setPart, shown, deal, edits, how, version, terms, checks }: {
  part: Part; setPart: (p: Part) => void;
  signedBy?: string; link: JSX.Element;
  onProof: () => void;
  reqs: Requirement[]; who: string; project: string; kind: string; yourName: string; setYourName: (s: string) => void;
  signedAt?: string; onLock: (how: Method) => void; onUnlock: () => void; /** Drop the unlocked draft and return to the last approved version. */ onBack?: () => void; msg: string; setMsg: (s: string) => void; resetMsg: () => void; edited: boolean;
  share: JSX.Element; onPrint: () => void; briefView: JSX.Element; checklist: JSX.Element | null; drifted: boolean; onAsk: () => void;
  /** What the client really approved. Without it (older projects) the card is worked out from the approved scope. */
  shown?: Agreement; deal: Deal; edits: Edits; how?: Method; version?: number; terms: ReactNode; /** Things to settle before sending. */ checks?: ReactNode;
}) {
  const [showMsg, setShowMsg] = useState(false), [by, setBy] = useState<Method>("message");
  const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  const Who = cap(who);
  // The same content the client gets through an approval link, so the two can never differ.
  const a = useMemo(() => shown ?? agreementOf(reqs, yourName, who, project, deal, edits), [shown, reqs, yourName, who, project, deal, edits]);
  const conflicts = reqs.filter(isConflict), vague = reqs.filter(r => r.status === "Unclear" && !isConflict(r) && !isLater(r));
  const say = { t: (en: string, ...x: (string | number)[]) => en.replace(/\{(\d)\}/g, (_, i) => String(x[+i] ?? "")), L: (x: string) => x, who: Who };
  const today = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  const toPrice = () => { const box = document.querySelector<HTMLInputElement>('.terms input[aria-label="Your price"]'); box?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); box?.focus({ preventScroll: true }); };
  const n = a.confirmed.length + a.provides.length + (a.limits?.length ?? 0);
  // After the yes there is nothing to send, and before it there is nothing to deliver.
  const on: Part = (part === "send" && signedAt) || (part === "list" && !checklist) ? "card" : part;
  return (<div className="appr">
    <Tabs<Part> label="Approve" on={on} pick={setPart} items={[["card", "Agreement"], signedAt ? ["list", "Checklist and payments"] : ["send", "Send for approval"], ["brief", "Full brief"]]} />
    {on === "card" && <>
    {/* what the client reads */}
    <article className={"agr" + (signedAt ? " ok" : "")}>
      {signedAt && <span className="stamp" aria-label="Approved">Approved</span>}
      <h2>Scope agreement{version && version > 1 ? `, version ${version}` : ""}</h2>
      <p className="ameta">{project}{project.toLowerCase().includes(kind.toLowerCase()) ? "" : ", " + kind}. {signedAt ? "Approved " + signedAt : "Prepared " + today}</p>
      {/* The two things both sides look for first */}
      <dl className="atot"><div><dt>{a.added?.length && a.total ? "Total price" : "Price"}</dt><dd>{a.total && a.total !== a.price ? a.total : a.price || (signedAt ? <em className="tag am">To be agreed</em> : <button className="setp" onClick={toPrice}>Set your price</button>)}</dd></div><div><dt>Ready by</dt><dd>{a.date || <em className="tag am">To be agreed</em>}</dd></div></dl>
      <Added a={a} say={say} />
      {a.budget && <p className="abudget">{who === "the client" ? "The client" : Who}’s budget: {a.budget}. {signedAt || a.price ? `${Who} does not see this line.` : "A budget is not a price, so your price is asked for below."}</p>}
      <button className="link wordslink" onClick={onProof}>See the client’s words behind each line</button>
      <h3 className="asec ok">{signedAt ? `Confirmed by ${who}` : `From what ${who} said`} <b>{n}</b></h3>
      <ul className="alines">
        <Agreed a={a} say={say} provides={t => <>{who === "the client" ? "Client" : Who} provides: {thing(t)}</>} />
        {n === 0 && <li className="as"><span>Nothing is confirmed yet. Ask the client first, in step 2.</span></li>}
      </ul>
      <Terms a={a} say={say} />
      {a.assumed.length > 0 && <><h3 className="asec am">Assumed, unless {who} says otherwise <b>{a.assumed.length}</b></h3>
        <ul className="alines">{a.assumed.map((x, i) => <li key={i} className="as"><span>{x.label}<small>{x.text}</small></span></li>)}</ul></>}
      {a.open.length > 0 && <><h3 className="asec op">Still open <b>{a.open.length}</b></h3>
        <ul className="alines">{a.open.map((x, i) => <li key={i} className="as"><span>{x.text}<small>{x.note}</small></span></li>)}</ul></>}
      <div className="asign">
        <label className="sig"><input value={shown?.from || yourName} readOnly={!!shown} onChange={e => setYourName(e.target.value)} placeholder="Your name" aria-label="Your name on the agreement" /><span>Prepared by you</span></label>
        <div className="sig">{signedAt ? <><b className="g">{signedBy ?? Who}</b><span>{METHOD[how ?? (signedBy ? "link" : "old")]}, {signedAt}</span></> : <><b className="w">Waiting for {who}</b><span>Says yes through the link, WhatsApp or email</span></>}</div>
      </div>
    </article>
    {conflicts.length > 0 && !signedAt && !checks && <div className="conf" role="alert"><b>Settle this before you ask for approval</b><p>{conflicts.map(c => c.why).join(" ")}</p><button className="rbtn" onClick={onAsk}>Ask {who}</button></div>}
    {!signedAt && terms}
    {!signedAt && checks}
    {vague.length > 0 && !signedAt && !checks && <p className="awarn">{vague.length} point{vague.length > 1 ? "s are" : " is"} still vague and will be listed as open. You can still send it.</p>}
    {drifted && <p className="awarn" role="note">The project has changed since this approval. This card shows what {who} approved. Unlock it to send the new version.</p>}
    <div className="aacts">{signedAt ? <><button className="rbtn" onClick={onPrint}>Print or save as PDF</button><button className="rbtn" onClick={onUnlock}>Unlock to edit</button></>
      : <><button className="btn primary" onClick={() => setPart("send")}>Next: send to {who}</button><button className="rbtn" onClick={onPrint}>Print or save as PDF</button>{onBack && <button className="rbtn" onClick={onBack}>Go back to the approved version</button>}</>}</div>
    </>}
    {on === "send" && <>
      {link}
      <section className="amore"><h2 className="rph">Or send it as a message</h2>
        {share}
        <button className="link" onClick={() => setShowMsg(v => !v)}>{showMsg ? "Hide" : "Edit"} the message {who} receives</button>
        {showMsg && <div className="amsg"><textarea className="abub" value={msg} onChange={e => setMsg(e.target.value)} aria-label="Approval message" />{edited && <button className="link" onClick={resetMsg}>Reset message</button>}</div>}
      </section>
      <section className="amore"><h2 className="rph">Did {who} already say yes?</h2><div className="ahow"><label>They said it <select value={by} onChange={e => setBy(e.target.value as Method)}>{HOW.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label><button className="ayes" onClick={() => onLock(by)}>{Who} said yes</button></div>
        <p className="hint">This is saved as your own note, not as {who === "the client" ? "the client’s" : who + "’s"} click on a link.</p></section>
    </>}
    {on === "brief" && <><button className="link backto" onClick={() => setPart("card")}>← Back to the agreement</button>{briefView}</>}
    {on === "list" && checklist}
  </div>);
}
