import { useState } from "react";
import { isLocal, linkUrl, OFF, type ApprovalLink } from "./links";

/** Step 3: make a link the client can open on a phone, and watch for the answer. */
export default function LinkPanel({ link, stale, who, project, yourName, create, withdraw, useNote, note }: {
  link?: ApprovalLink; stale: boolean; who: string; project: string; yourName: string;
  create: () => Promise<string>; withdraw: () => void; useNote: (text: string) => void; note: (s: string) => void;
}) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const make = async () => { setBusy(true); setErr(await create()); setBusy(false); };
  const url = link && linkUrl(link.token);
  const text = `Hi${who === "the client" ? "" : " " + who}, here is everything we agreed for ${project}. Please check it and say yes here: ${url}`;
  const change = link?.status === "change" && !stale;
  const live = link && link.status === "pending" && !stale;
  return (<section className="apl" aria-label="Approval link">
    <div className="apt"><b>{live ? `Waiting for ${who}` : change ? `${link.name} asked for a change` : `Let ${who} approve on their phone`}</b>
      <p>{live ? "This page updates by itself when the answer comes." : change ? <q>{link.note}</q>
        : stale ? "The project changed after you made the last link. Make a new one so the client sees the latest version."
        : "They open a link, read the agreement and slide to say yes. No account needed."}</p></div>
    {live ? <>
      <div className="apu"><input readOnly value={url} aria-label="Approval link" onFocus={e => e.target.select()} /><button className="rbtn p" onClick={async () => { try { await navigator.clipboard.writeText(url!); note("Link copied"); } catch { note("Select the link and copy it."); } }}>Copy link</button></div>
      <div className="apb"><a className="rbtn" href={"https://wa.me/?text=" + encodeURIComponent(text)} target="_blank" rel="noopener noreferrer">Send on WhatsApp</a><a className="rbtn" href={url} target="_blank" rel="noopener noreferrer">See what the client sees</a><button className="rbtn" onClick={withdraw}>Cancel this link</button></div>
      {isLocal() && <p className="apn">You are running BriefReady on this computer, so the link opens only here. It works on any phone once the app is online.</p>}
    </> : <div className="apb">
      {change && <button className="rbtn p" onClick={() => useNote(link.note ?? "")}>Read it as {who === "the client" ? "the client’s" : who + "’s"} reply</button>}
      <button className={"rbtn" + (change ? "" : " p")} disabled={busy} onClick={make}>{busy ? "Making the link…" : link ? "Make a new link" : "Make an approval link"}</button>
      {!link && <small>Anyone with the link can read this agreement{yourName ? "" : ". Add your name on the card first, so they know who sent it"}.</small>}
    </div>}
    {err && <p className="ferr" role="alert">{err === OFF ? "Approval links are not switched on for this copy of BriefReady yet. Use the message below instead." : err}</p>}
  </section>);
}
