import { useEffect, useMemo, useState } from "react";
import { useTyping } from "./route";
import type { Requirement } from "./types";
import { checkChange, changeReply, name, type Change } from "./change";
import { fullText } from "./details";

const KIND: Record<string, [string, string]> = { new: ["New work", "c-m"], changed: ["Changed", "c-v"], removed: ["Removed", "c-v"], within: ["Same", "c-c"], settled: ["Now answered", "c-c"] };
const split = (s?: string) => { const m = s?.match(/^([^:]{2,40}):\s*(.+)$/); return m ? { k: m[1].trim(), v: m[2].trim() } : { k: "", v: s?.trim() ?? "" }; };

/** Step 4: compare a new client message with the approved scope, reply, and update the scope if the client agrees. */
export default function Extra({ id, reqs, type, who, signedAt, sample, share, onAccept, onAsked }: {
  onAsked: (cs: Change[]) => void;
  id: string;
  reqs: Requirement[]; type: string; who: string; signedAt?: string; sample: string;
  share: (text: string) => JSX.Element; onAccept: (msg: string, extra: { text: string; quote: string }[], dropped: string[]) => void;
}) {
  const [msg, setMsg] = useTyping("extra." + id);
  const [edit, setEdit] = useState<string | null>(null);
  const cs = useMemo(() => checkChange(reqs, msg, type), [reqs, msg, type]);
  useEffect(() => { onAsked(cs); }, [cs, onAsked]);
  const n = (k: string) => cs.filter(c => c.kind === k).length;
  const real = cs.some(c => c.kind !== "within");
  const signedText = (t?: string) => { const r = reqs.find(x => x.text === t); return r ? fullText(r) : t; };
  const reply = edit ?? (cs.length ? changeReply(cs) : "");
  const agreed = signedAt ? signedAt.split(",")[0] : "now";
  const Who = who.charAt(0).toUpperCase() + who.slice(1);
  const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  return (<div className="xtra">
    <section className="xpaste">
      <div className="rth"><b>New message from {who}</b>{signedAt ? <span>Scope approved {signedAt}</span> : <span className="warn">Scope not locked yet: comparing with the current brief</span>}</div>
      <textarea value={msg} onChange={e => { setMsg(e.target.value); setEdit(null); }} placeholder={`Paste what ${who} sent after the scope was agreed…`} aria-label="New client message" rows={3} />
      <div className="xpa"><button className="rbtn" onClick={() => { setMsg(sample); setEdit(null); }}>Try a sample</button>{msg && <button className="rbtn" onClick={() => { setMsg(""); setEdit(null); }}>Clear</button>}</div>
    </section>
    {msg.trim() && cs.length === 0 && <p className="xnone">No change found against the agreed scope. Read the message yourself too: this only knows the items BriefReady can extract.</p>}
    {cs.length > 0 && <div className="xgrid">
      <section className="xtable" aria-label="Changes">
        <p className="xsum">{([["new", "new"], ["changed", "changed"], ["removed", "removed"], ["settled", "now answered"], ["within", "already agreed"]] as const).filter(([k]) => n(k)).map(([k, l]) => `${n(k)} ${l}`).join(" · ")}</p>
        <div className="xr xh"><span>Change</span><span>Agreed {signedAt ? "on " + agreed : ""}</span><span>Now asked</span></div>
        {cs.map(c => { const now = split(c.label.replace(/^Extra request:\s*/i, "")); const old = split(signedText(c.signed)); const [l, cls] = KIND[c.kind] ?? ["Change", "c-v"]; return (
          <div key={c.id} className="xr" title={`${who} wrote “${c.quote.trim()}”. ${c.why}`}>
            <span><em className={"chip " + cls}>{l}</em>{(now.k || old.k) && <small>{now.k || old.k}</small>}</span>
            <span className="xo">{c.kind === "new" || c.kind === "settled" ? <><span aria-hidden="true">—</span><span className="vh">not agreed before</span></> : c.kind === "changed" ? <s>{old.v}</s> : old.v || now.v}</span>
            <span className="xn">{c.kind === "removed" ? <s>{now.v}</s> : <b>{cap(now.v)}</b>}</span>
          </div>); })}
      </section>
      <section className="apreview">
        <div className="rth"><b>Your reply</b>{edit !== null ? <button className="link" onClick={() => setEdit(null)}>Reset</button> : <span>click to edit</span>}</div>
        <textarea className="abub" value={reply} onChange={e => setEdit(e.target.value)} aria-label="Reply to the client" />
        {share(reply)}
        <button className="ayes wide" disabled={!real} title={real ? undefined : "Nothing new to add: all of this is already agreed"} onClick={() => { onAccept(msg, cs.filter(c => c.kind === "new").map(c => ({ text: name(c), quote: c.quote.trim() })), cs.filter(c => c.kind === "removed").map(c => c.signed ?? "")); setMsg(""); setEdit(null); }}>{real ? `${Who} agreed · update the scope` : "Nothing to update"}</button>
      </section>
    </div>}
  </div>);
}
