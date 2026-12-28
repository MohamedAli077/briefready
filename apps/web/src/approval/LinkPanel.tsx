import { useState } from "react";
import { LANGS, say, type Lang } from "../lang";
import { isDemoLink } from "../demolinks";
import { isLocal, linkUrl, OFF, type ApprovalLink, type Part } from "./links";
import type { Agreement } from "./agreement";
import { pointText, split } from "./parts";
import { useCopied } from "../copy";
import { closeLink, useClosing } from "../closing";

/** The points a client agreed to one by one, and the ones still open. */
function Answered({ a, parts }: { a: Agreement; parts: Part[] }) {
  const { yes, no } = split(a, parts);
  return <><p>Nothing is approved as a whole yet. {no.length ? `${yes.length} of ${yes.length + no.length} points are agreed.` : "Every point was ticked, but the client did not say yes to the whole agreement."}</p>
    {no.length > 0 && <><b className="ptt">Still open</b><ul className="ptl">{no.map(p => <li key={p.key}>{pointText(p)}</li>)}</ul></>}
    <details className="ptd"><summary>Agreed points ({yes.length})</summary><ul className="ptl">{yes.map(p => <li key={p.key}>{pointText(p)}</li>)}</ul></details></>;
}

/** The Cancel button, and what it really did. A link is cancelled when the server has confirmed it, not when the button was pressed. */
export function CancelLink({ token, cancel }: { token: string; cancel: () => void }) {
  const c = useClosing().find(x => x.token === token);
  return <button className="rbtn" disabled={c?.state === "busy"} onClick={cancel}>{c?.state === "busy" ? "Cancelling…" : c ? "Try to cancel again" : "Cancel this link"}</button>;
}
export function CancelNote({ token }: { token: string }) {
  const c = useClosing().find(x => x.token === token);
  return c?.state === "unsure" ? <p className="ferr" role="alert">The cancellation could not be confirmed. The client may still be able to open this link. Check your internet and try again.</p> : null;
}
/** Links that were replaced or overtaken, and that the server has not confirmed as closed yet. */
export function OldLinks({ pid, shown }: { pid: string; /** Links that have their own Cancel button on the page. */ shown: string[] }) {
  const cs = useClosing().filter(c => c.pid === pid && !shown.includes(c.token)), open = cs.filter(c => c.state === "unsure"); if (!open.length) return null;
  return <p className="snote warn" role="alert">{open.length === 1 ? "One old link" : `${open.length} old links`} could not be closed yet, so the client may still open {open.length === 1 ? "it" : "them"}. <button className="link" onClick={() => open.forEach(c => void closeLink(c))}>Try again</button></p>;
}

export const demoText = (who: string) => `This is a demo, so you can play ${who} yourself in another tab of this browser. The link does not open on another phone or computer. For a link that does, make your own project.`;

/** In the demo the visitor plays the client. The link opens in a new tab of this browser, and nothing is sent. */
export function DemoLink({ token, url, cancel }: { token: string; url: string; cancel: () => void }) {
  return <><div className="apb"><a className="rbtn p" href={url} target="_blank" rel="noopener noreferrer">Open it as the client</a><CancelLink token={token} cancel={cancel} /></div>
    <p className="apn">You play the client now. Answer in the new tab, then come back here: the answer arrives by itself. In a real project you send this link on WhatsApp or by email.</p></>;
}

/** A link that is waiting for its answer: copy it, send it, look at it, cancel it. */
export function LinkBox({ token, text, cancel, note }: { token: string; text: string; cancel: () => void; note?: (s: string) => void }) {
  const url = linkUrl(token), [ok, put] = useCopied();
  if (isDemoLink(token)) return <DemoLink token={token} url={url} cancel={cancel} />;
  return (<><div className="apu"><input readOnly value={url} aria-label="Approval link" onFocus={e => e.target.select()} /><button className={"rbtn p cpy" + (ok ? " done" : "")} onClick={async () => note?.((await put(url)) ? "Link copied" : "Select the link and copy it.")}><span>Copy link</span>{ok && <span className="cpok"><i className="tk" aria-hidden="true" />Copied</span>}</button></div>
    <div className="apb"><a className="rbtn" href={"https://wa.me/?text=" + encodeURIComponent(text)} target="_blank" rel="noopener noreferrer">Send on WhatsApp</a><a className="rbtn" href={url} target="_blank" rel="noopener noreferrer">See what the client sees</a><CancelLink token={token} cancel={cancel} /></div>
    <CancelNote token={token} />
    {isLocal() && <p className="apn">You are running BriefReady on this computer, so the link opens only here. It works on any phone once the app is online.</p>}</>);
}

/** Step 3: make a link the client can open on a phone, and watch for the answer. */
export default function LinkPanel({ demo, lang, setLang, link, stale, who, project, yourName, create, withdraw, useNote, note }: {
  /** In the demo the visitor plays the client. */ demo?: boolean; lang: Lang; setLang: (l: Lang) => void; link?: ApprovalLink; stale: boolean; who: string; project: string; yourName: string;
  create: () => Promise<string>; withdraw: () => void; useNote: (text: string) => void; note: (s: string) => void;
}) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const make = async () => { setBusy(true); setErr(await create()); setBusy(false); };
  const url = link && linkUrl(link.token);
  const text = say(lang, "Hi{0}, here is the full plan for {1}. Please check it and say yes here: {2}", who === "the client" ? "" : " " + who, project, url ?? "");
  const change = link?.status === "change" && !stale, some = link?.status === "partial" && !stale;
  const live = link && link.status === "pending" && !stale;
  return (<section className="apl" aria-label="Approval link">
    <div className="apt"><b>{live ? `Waiting for ${who}` : change ? `${link.name} asked for a change` : some ? `${link.name} agreed to a part of it` : demo ? `Preview the approval as ${who}` : `Let ${who} approve on their phone`}</b>
      {some && link.shown && <Answered a={link.shown} parts={link.parts ?? []} />}
      <p>{live ? "This page updates by itself when the answer comes." : change ? <q>{link.note}</q> : some ? <>{link.note && <><q>{link.note}</q> </>}Change what is open, then send a new link with the whole agreement.</>
        : link?.gone ? "The server no longer knows the last link, so the client cannot open it. Make a new one."
        : stale ? "The project changed after you made the last link. Make a new one so the client sees the latest version."
        : demo ? demoText(who) : "They open a link, read the agreement and slide to say yes. No account needed."}</p></div>
    {live ? <LinkBox token={link.token} text={text} cancel={withdraw} note={note} /> : <>
      <div className="askf"><span id="apll">{who === "the client" ? "The client" : who} reads</span><div className="lpick" role="group" aria-labelledby="apll">{LANGS.map(l => <button key={l.id} aria-pressed={lang === l.id} onClick={() => setLang(l.id)}>{l.own}</button>)}</div></div>
      <div className="apb">
      {change && <button className="rbtn p" onClick={() => useNote(link.note ?? "")}>Read it as {who === "the client" ? "the client’s" : who + "’s"} reply</button>}
      <button className={"rbtn" + (change ? "" : " p")} disabled={busy} onClick={make}>{busy ? "Making the link…" : link ? "Make a new link" : demo ? `Preview approval as ${who}` : "Make an approval link"}</button>
      {!link && !demo && <small>Anyone with the link can read this agreement and answer it, so send it only to your client. An approved page stays open for them{yourName ? "" : ". Add your name on the card first, so they know who sent it"}.</small>}
    </div></>}
    {err && <p className="ferr" role="alert">{err === OFF ? "Approval links are not switched on for this copy of BriefReady yet. Use the message below instead." : err}</p>}
  </section>);
}
