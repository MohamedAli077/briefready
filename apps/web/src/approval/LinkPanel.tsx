import { useState } from "react";
import { LANGS, say, type Lang } from "../lang";
import { isLocal, linkUrl, OFF, type ApprovalLink, type Part } from "./links";
import { useCopied } from "../copy";

const PART: Record<Part, string> = { scope: "the work", price: "the price", date: "the date" };
/** The parts a client agreed to, and the ones still open. */
export const partsText = (ps: Part[] = []) => { const all = Object.keys(PART) as Part[], yes = all.filter(p => ps.includes(p)).map(p => PART[p]), no = all.filter(p => !ps.includes(p)).map(p => PART[p]); return `Agreed to ${yes.join(" and ")}. Still open: ${no.join(" and ") || "nothing"}.`; };

/** A link that is waiting for its answer: copy it, send it, look at it, cancel it. */
export function LinkBox({ token, text, cancel, note }: { token: string; text: string; cancel: () => void; note?: (s: string) => void }) {
  const url = linkUrl(token), [ok, put] = useCopied();
  return (<><div className="apu"><input readOnly value={url} aria-label="Approval link" onFocus={e => e.target.select()} /><button className={"rbtn p cpy" + (ok ? " done" : "")} onClick={async () => note?.((await put(url)) ? "Link copied" : "Select the link and copy it.")}><span>Copy link</span>{ok && <span className="cpok"><i className="tk" aria-hidden="true" />Copied</span>}</button></div>
    <div className="apb"><a className="rbtn" href={"https://wa.me/?text=" + encodeURIComponent(text)} target="_blank" rel="noopener noreferrer">Send on WhatsApp</a><a className="rbtn" href={url} target="_blank" rel="noopener noreferrer">See what the client sees</a><button className="rbtn" onClick={cancel}>Cancel this link</button></div>
    {isLocal() && <p className="apn">You are running BriefReady on this computer, so the link opens only here. It works on any phone once the app is online.</p>}</>);
}

/** Step 3: make a link the client can open on a phone, and watch for the answer. */
export default function LinkPanel({ lang, setLang, link, stale, who, project, yourName, create, withdraw, useNote, note }: {
  lang: Lang; setLang: (l: Lang) => void; link?: ApprovalLink; stale: boolean; who: string; project: string; yourName: string;
  create: () => Promise<string>; withdraw: () => void; useNote: (text: string) => void; note: (s: string) => void;
}) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const make = async () => { setBusy(true); setErr(await create()); setBusy(false); };
  const url = link && linkUrl(link.token);
  const text = say(lang, "Hi{0}, here is everything we agreed for {1}. Please check it and say yes here: {2}", who === "the client" ? "" : " " + who, project, url ?? "");
  const change = link?.status === "change" && !stale, some = link?.status === "partial" && !stale;
  const live = link && link.status === "pending" && !stale;
  return (<section className="apl" aria-label="Approval link">
    <div className="apt"><b>{live ? `Waiting for ${who}` : change ? `${link.name} asked for a change` : some ? `${link.name} agreed to a part of it` : `Let ${who} approve on their phone`}</b>
      <p>{live ? "This page updates by itself when the answer comes." : change ? <q>{link.note}</q> : some ? <>{partsText(link.parts)}{link.note && <> <q>{link.note}</q></>} Change what is open, then send a new link.</>
        : stale ? "The project changed after you made the last link. Make a new one so the client sees the latest version."
        : "They open a link, read the agreement and slide to say yes. No account needed."}</p></div>
    {live ? <LinkBox token={link.token} text={text} cancel={withdraw} note={note} /> : <>
      <div className="askf"><span id="apll">{who === "the client" ? "The client" : who} reads</span><div className="lpick" role="group" aria-labelledby="apll">{LANGS.map(l => <button key={l.id} aria-pressed={lang === l.id} onClick={() => setLang(l.id)}>{l.own}</button>)}</div></div>
      <div className="apb">
      {change && <button className="rbtn p" onClick={() => useNote(link.note ?? "")}>Read it as {who === "the client" ? "the client’s" : who + "’s"} reply</button>}
      <button className={"rbtn" + (change ? "" : " p")} disabled={busy} onClick={make}>{busy ? "Making the link…" : link ? "Make a new link" : "Make an approval link"}</button>
      {!link && <small>Anyone with the link can read this agreement{yourName ? "" : ". Add your name on the card first, so they know who sent it"}.</small>}
    </div></>}
    {err && <p className="ferr" role="alert">{err === OFF ? "Approval links are not switched on for this copy of BriefReady yet. Use the message below instead." : err}</p>}
  </section>);
}
