import { useRef, useState } from "react";
import { still } from "./motion";
import { SAMPLES } from "./data";
import { isChat, parseChat, senders, guessMe, dates, NOT_TRANSCRIBED } from "./chat";
import { readChatFile } from "./voice";
import VoiceTools from "./VoiceTools";
import { Chat, Spark } from "./icons";

export interface ComposerProps { draft: string; setDraft: (s: string) => void; start: () => void; me: string; setMe: (s: string) => void; exclude: string[]; setExclude: (s: string[]) => void; from: string; setFrom: (s: string) => void; note: (s: string) => void; samples?: boolean; autoFocus?: boolean; demo?: () => void; /** Opens the made-up project that is already under way. */ whole?: () => void }

/** The message box: paste, import a WhatsApp chat, dictate or add a voice note, then review. */
export default function Composer({ draft, setDraft, start, me, setMe, exclude, setExclude, from, setFrom, note, samples = true, autoFocus, demo, whole }: ComposerProps) {
  const [loading, setLoading] = useState(""), box = useRef<HTMLDivElement>(null), latest = useRef(draft); latest.current = draft; // a file can take a while, and typing goes on
  /** The box lights up once when something is pasted, so it is clear that the text arrived. */
  const landed = () => { if (!still()) box.current?.animate?.([{ boxShadow: "0 0 0 4px var(--pick)" }, { boxShadow: "0 0 0 4px transparent" }], { duration: 600, easing: "cubic-bezier(.2,0,0,1)" }); };
  const chatMsgs = isChat(draft) ? parseChat(draft) : null;
  const people = chatMsgs ? senders(chatMsgs) : [];
  const who = chatMsgs && (people.includes(me) || !chatMsgs[0].date && me === "Me") ? me : chatMsgs ? guessMe(chatMsgs) : "";
  const others = people.filter(p => p !== who);
  const days = chatMsgs ? dates(chatMsgs) : [];
  const silent = chatMsgs ? chatMsgs.filter(m => m.text === NOT_TRANSCRIBED).length : 0;
  const work = useRef<AbortController | null>(null), cancel = () => { work.current?.abort(); setLoading(""); note("Stopped. Nothing was added."); };
  const loadFile = async (f?: File) => {
    if (!f) return;
    if (!/\.zip$/i.test(f.name) && f.size > 5_000_000) return note("That chat file is over 5 MB.");
    const w = new AbortController(); work.current = w; setLoading("Reading the chat…");
    const r = await readChatFile(f, s => { if (!w.signal.aborted) setLoading(s); }, w.signal); if (w.signal.aborted) return;
    setLoading("");
    if (r.error && !r.raw) return note(r.error);
    setDraft(r.raw); landed(); setMe(""); setExclude([]); setFrom("");
    if (r.notes) note(r.done === r.notes ? `Chat loaded. ${r.done} voice note(s) transcribed. Check them before you rely on them.` : `Chat loaded. ${r.done} of ${r.notes} voice notes transcribed.${r.error ? " " + r.error : ""}`);
  };
  const submitKey = (e: React.KeyboardEvent) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); start(); } };
  return (<>
          <div className="composer" ref={box}>
            {chatMsgs && <div className="chatbar" role="status">
              <b>{chatMsgs[0].date ? "WhatsApp chat" : "Chat"}: {chatMsgs.length} messages from {people.length} people</b>
              <div className="chatopts">
                <label>You are <select value={who} onChange={e => setMe(e.target.value)}>{people.map(p => <option key={p} value={p}>{p}</option>)}</select></label>
                {days.length > 1 && <label>Start from <select value={from || days[0]} onChange={e => setFrom(e.target.value === days[0] ? "" : e.target.value)}>{days.map(d => <option key={d} value={d}>{d}</option>)}</select></label>}
                {others.length > 1 && <fieldset className="who"><legend>Client:</legend>{others.map(p => <label key={p}><input type="checkbox" checked={!exclude.includes(p)} onChange={e => setExclude(e.target.checked ? exclude.filter(x => x !== p) : [...exclude, p])} /> {p}</label>)}</fieldset>}
              </div>
              {silent > 0 && <span className="muted">{silent} voice note(s) have no text. Import the chat as a .zip with media to transcribe them.</span>}
            </div>}
            <label htmlFor="req" className="vh">Client message</label>
            <textarea id="req" onPaste={landed} onKeyDown={submitKey} className="paste serif" rows={6} autoFocus={autoFocus} value={draft} onChange={e => setDraft(e.target.value)} placeholder="Paste the client’s message here…" />
            <div className="cbar">
              <label className={"tbtn file" + (loading ? " busy" : "")} title="Import a WhatsApp chat export (.txt or .zip)"><Chat /><span>{loading || "Import chat"}</span><input type="file" accept=".txt,.zip,text/plain,application/zip" aria-label="Import a WhatsApp chat export" disabled={!!loading} onChange={e => { loadFile(e.target.files?.[0]); e.target.value = ""; }} /></label>
              {loading && <button type="button" className="tbtn" onClick={cancel}>Cancel</button>}
              <VoiceTools compact id="lv0" note={note} onText={t => setDraft((latest.current ? latest.current + "\n" : "") + t)} />
              <span className="sp" />
              {demo && !draft.trim() && <button type="button" className="tbtn demo" onClick={demo} title="Loads a sample WhatsApp chat and reviews it"><Spark /><span>Try a demo</span></button>}
              {draft.trim() && <span className="kbd">Ctrl + Enter</span>}
              <button className="btn primary" onClick={start} disabled={draft.trim().length < 8}>Review request</button>
            </div>
          </div>
          {samples && <div className="samples"><span>No message handy? Try one:</span>{SAMPLES.filter(s => s.label !== "Injection test").map(s => <button key={s.label} className="chip" onClick={() => setDraft(s.text)}>{s.label}</button>)}{whole && <button className="chip" onClick={whole}>See a finished example</button>}</div>}
  </>);
}
