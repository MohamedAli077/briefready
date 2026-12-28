import { useState } from "react";
import { isDemoLink } from "../demolinks";
import { CancelLink, CancelNote, DemoLink, demoText } from "../approval/LinkPanel";
import { isLocal } from "../approval/links";
import { LANGS, say, type Lang } from "../lang";
import { askUrl, EXTRA, online, type AskLink } from "./links";
import { dateInEnglish, inEnglish } from "./reply";
import { useCopied } from "../copy";

/** Step 2, Send: one link with the ticked questions. The answers come back into the project by themselves. */
export default function AskPanel({ demo, link, count, stale, who, yourName, setYourName, lang, setLang, create, withdraw, again, onSeeAnswers, note }: {
  /** In the demo the visitor plays the client. */ demo?: boolean; link?: AskLink; count: number; stale: boolean; who: string; yourName: string; setYourName: (s: string) => void; lang: Lang; setLang: (l: Lang) => void;
  create: () => Promise<string>; withdraw: () => void; /** Set when the answers were taken out again with Undo. */ again?: () => void; onSeeAnswers: () => void; note: (s: string) => void;
}) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [ok, put] = useCopied();
  const live = link?.status === "pending" && !stale, url = link ? askUrl(link.token) : "";
  const Who = who.charAt(0).toUpperCase() + who.slice(1);
  const text = link ? say(link.lang, "Hi{0}, thanks for your message! Before I send the quote, please tap your answers here. It takes two minutes: {1}", who === "the client" ? "" : " " + who, url) : "";
  const make = async () => { if (busy) return; setBusy(true); setErr(await create()); setBusy(false); };
  const got = link?.given?.filter(g => link.asked.some(q => q.id === g.id)).length ?? 0;
  return (<section className="apl askl" aria-label="Answer link">
    <div className="apt"><b>{live ? `Waiting for ${who}` : link?.status === "done" ? `${link.name} answered ${got} of ${link.asked.length}` : demo ? `Preview the questions as ${who}` : `Let ${who} answer on their phone`}</b>
      <p>{live ? "The answers come into this project by themselves." : link?.status === "done" ? (again ? "You took these answers out of the project." : "The score, the brief and the agreement are already updated.")
        : link?.gone ? "The server no longer knows the last link, so the client cannot open it. Make a new one."
        : link?.status === "pending" ? "You changed the questions after making the last link. Make a new one so the client sees them."
        : demo ? demoText(who) : `${Who} opens one link, taps the answers or types their own, and signs with their name. No account, and nothing for you to copy back. Anyone with the link can answer, so send it only to them.`}</p></div>
    {live && isDemoLink(link!.token) ? <DemoLink token={link!.token} url={url} cancel={withdraw} /> : live ? <>
      <div className="apu"><input readOnly value={url} aria-label="Answer link" onFocus={e => e.target.select()} /><button className={"rbtn cpy" + (ok ? " done" : "")} onClick={async () => note((await put(url)) ? "Link copied" : "Select the link and copy it.")}><span>Copy link</span>{ok && <span className="cpok"><i className="tk" aria-hidden="true" />Copied</span>}</button></div>
      <div className="apb"><a className="rbtn p" href={"https://wa.me/?text=" + encodeURIComponent(text)} target="_blank" rel="noopener noreferrer">Send on WhatsApp</a><a className="rbtn" href={url} target="_blank" rel="noopener noreferrer">See what the client sees</a><CancelLink token={link.token} cancel={withdraw} /></div>
      <CancelNote token={link.token} />
      {isLocal() && <p className="apn">You are running BriefReady on this computer, so the link opens only here. It works on any phone once the app is online.</p>}
    </> : <>
      {link?.status === "done" && <div className="apb">{again ? <button className="rbtn p" onClick={again}>Put the answers back</button> : <button className="rbtn p" onClick={onSeeAnswers}>See the answers</button>}</div>}
      {count > 0 && <div className="askm">
        <div className="askf"><span id="askl">{Who} reads</span><div className="lpick" role="group" aria-labelledby="askl">{LANGS.map(l => <button key={l.id} aria-pressed={lang === l.id} onClick={() => setLang(l.id)}>{l.own}</button>)}</div></div>
        <label className="askf"><span>From</span><input value={yourName} maxLength={80} onChange={e => setYourName(e.target.value)} placeholder="Your name" /></label>
        <button className={"rbtn" + (link?.status === "done" ? "" : " p")} disabled={busy || !online()} onClick={make}>{busy ? "Making the link…" : link?.status === "done" ? `Ask ${count} more` : link ? "Make a new link" : demo ? `Preview ${count} question${count === 1 ? "" : "s"} as ${who}` : `Make a link with ${count} question${count === 1 ? "" : "s"}`}</button></div>}
    </>}
    {!online() && <p className="apn">Links need the BriefReady server, which this copy is not connected to. Send the message below instead.</p>}
    {err && <p className="ferr" role="alert">{err}</p>}
  </section>);
}

/** What came back, question by question, in the client's own words. */
export function LinkAnswers({ link }: { link: AskLink }) {
  const extra = link.given?.find(g => g.id === EXTRA)?.text;
  return (<div className="lans"><h2>{link.name} answered through the link</h2><dl>{link.asked.map(q => {
    const g = link.given?.find(x => x.id === q.id), own = g ? [g.picks.join(", "), g.text].filter(Boolean).join(". ") : "";
    const en = own ? dateInEnglish(inEnglish(own).text) : "";
    return <div key={q.id}><dt>{q.text}</dt><dd className={own ? "" : "no"} lang={own && en !== own ? link.lang : undefined}>{own || (g?.unsure ? "Not sure yet" : "Skipped")}{en !== own && <small lang="en">{en}</small>}</dd></div>;
  })}{extra && <div><dt>Anything else to add?</dt><dd>{extra}</dd></div>}</dl></div>);
}
