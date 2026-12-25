import { useEffect, useRef, useState } from "react";
import { canDictate, dictate, transcribe } from "./voice";
import { FILES, fromClient, readFile } from "./files";
import { Mic, Page, Wave } from "./icons";
import { voiceOk } from "./voiceOk";

const LANGS: [string, string][] = [["en-IN", "English (India)"], ["hi-IN", "Hindi"], ["te-IN", "Telugu"]];

/** Dictate with the microphone, or import a voice note to be transcribed. Text is appended, never replaced. */
export default function VoiceTools({ onText, note, id, compact }: { onText: (t: string) => void; note: (s: string) => void; id: string; compact?: boolean }) {
  const [lang, setLang] = useState("en-IN");
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const stop = useRef<(() => void) | null>(null);
  /** Stops the file or recording that is being read now. */
  const work = useRef<AbortController | null>(null);
  useEffect(() => () => { stop.current?.(); work.current?.abort(); }, []);
  const cancel = () => { work.current?.abort(); setBusy(false); setReading(false); note("Stopped. Nothing was added."); };
  const toggle = () => {
    if (on) { stop.current?.(); return; }
    setOn(true);
    stop.current = dictate(lang, t => onText(t), err => { setOn(false); stop.current = null; if (err) note(err); });
  };
  const file = async (f?: File) => {
    if (!f) return;
    if (f.size > 15_000_000) return note("Voice note is over 15 MB.");
    if (!(await voiceOk())) return note("The recording was not sent.");
    setBusy(true); note("Transcribing voice note…");
    const w = new AbortController(); work.current = w; const r = await transcribe(f, f.name, w.signal); if (w.signal.aborted) return;
    setBusy(false);
    if ("error" in r) return note(r.error);
    if (!r.text) return note("No speech found in that voice note.");
    onText("(voice note) " + r.text); note("Voice note added. Check the transcript before you rely on it.");
  };
  const [reading, setReading] = useState(false);
  const page = async (f?: File) => {
    if (!f) return;
    setReading(true); const w = new AbortController(); work.current = w; const r = await readFile(f, w.signal); if (w.signal.aborted) return; setReading(false);
    if ("error" in r) return note(r.error);
    // In the reply box only the client's side of a chat counts.
    onText(compact ? r.text : fromClient(r.text)); note((r.ai ? "Text added. AI read it from the file, so compare it with the original." : "Text added from the PDF. Check it before you go on.") + (r.cut ? " The file was long, so the end is missing." : "") + (r.missed ? " Some pages are pictures. Their text is not here, because the AI did not read them." : ""));
  };
  const pageInput = <input type="file" accept={FILES} aria-label="Read a PDF, a photo or a screenshot" disabled={reading || busy} onChange={e => { void page(e.target.files?.[0]); e.target.value = ""; }} />;
  const langSel = <><label className="vh" htmlFor={id + "-lang"}>Spoken language</label>
    <select id={id + "-lang"} className={compact ? "tsel" : undefined} value={lang} onChange={e => setLang(e.target.value)} disabled={on} title="Language you will speak">{LANGS.map(([k, l]) => <option key={k} value={k}>{compact ? l.replace(" (India)", "") : l}</option>)}</select></>;
  if (compact) return (<div className="voice compact" role="group" aria-label="Voice input">
    {canDictate() && <button type="button" className={"tbtn" + (on ? " rec" : "")} aria-pressed={on} onClick={toggle} title="Speak the message. Your browser turns it into text, and may send the sound to its maker to do that."><Mic /><span>{on ? "Stop" : "Dictate"}</span></button>}
    <label className={"tbtn file" + (busy ? " busy" : "")} title="Import a voice note to transcribe"><Wave /><span>{busy ? "Transcribing…" : "Voice note"}</span><input type="file" accept="audio/*,.opus,.ogg,.m4a,.mp3,.aac,.wav" aria-label="Import a voice note" disabled={busy || reading} onChange={e => { file(e.target.files?.[0]); e.target.value = ""; }} /></label>
    <label className={"tbtn file" + (reading ? " busy" : "")} title="Read the text in a PDF, a photo or a screenshot"><Page /><span>{reading ? "Reading…" : "PDF or photo"}</span>{pageInput}</label>
    {(busy || reading) && <button type="button" className="tbtn" onClick={cancel}>Cancel</button>}
    {langSel}
  </div>);
  return (<div className="voice" role="group" aria-label="Voice input">
    <label className="vh" htmlFor={id + "-lang"}>Spoken language</label>
    <select id={id + "-lang"} value={lang} onChange={e => setLang(e.target.value)} disabled={on}>{LANGS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
    {canDictate() && <button type="button" className={"btn ghost" + (on ? " rec" : "")} aria-pressed={on} onClick={toggle}>{on ? "Stop dictating" : "Dictate"}</button>}
    <label className={"btn ghost file" + (busy ? " busy" : "")}>{busy ? "Transcribing…" : "Voice note"}<input type="file" accept="audio/*,.opus,.ogg,.m4a,.mp3,.aac,.wav" aria-label="Import a voice note" disabled={busy || reading} onChange={e => { file(e.target.files?.[0]); e.target.value = ""; }} /></label>
    <label className={"btn ghost file" + (reading ? " busy" : "")}>{reading ? "Reading…" : "PDF or photo"}{pageInput}</label>
    {(busy || reading) && <button type="button" className="btn ghost" onClick={cancel}>Cancel</button>}
  </div>);
}
