import { useRef, useState, type ReactNode } from "react";
import { code, statusOf, verdicts, type HandPayload, type Verdict } from "../deal/handin";
import { keepOwn, answerLink, failed, when, type Answer } from "./links";

type T = (en: string, ...x: (string | number)[]) => string;
const CHOICE: [Verdict, string][] = [["ok", "I accept it"], ["fix", "Needs a change"], ["none", "Not there yet"]];
/** A web address in the freelancer's note opens in a new tab. Everything else stays text. */
const linked = (s: string) => s.split(/(https?:\/\/[^\s<>"]+)/).map((x, i) => (i % 2 ? <a key={i} href={x} target="_blank" rel="noopener noreferrer">{x}</a> : x));

/** The client looks at finished work, part by part. It asks for no account, and says nothing about payment. */
export default function HandinPage({ token, a, p, set, t, L, pick, lang, hints }: { token: string; a: Answer; p: HandPayload; set: (a: Answer) => void; t: T; L: (s: string) => ReactNode; pick: ReactNode; lang: string; hints: ReactNode }) {
  const items = p.delivery.items, who = p.from || t("Someone you work with"), nameBox = useRef<HTMLInputElement>(null), sending = useRef(false);
  const [name, setName] = useState(""), [note, setNote] = useState(""), [each, setEach] = useState(false), [vs, setVs] = useState<(Verdict | undefined)[]>(items.map(() => undefined)), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  async function send(all: boolean) {
    setErr(""); if (sending.current) return;
    const status = all ? "yes" : statusOf(vs);
    if (name.trim().length < 2) { setErr("Type your name first."); nameBox.current?.focus(); return; }
    if (!status) return setErr("Choose an answer for every part.");
    if (status !== "yes" && note.trim().length < 3) return setErr("Write in a few words what is missing or wrong.");
    sending.current = true; setBusy(true);
    const r = await answerLink(token, status, name, status === "yes" ? "" : note, status === "yes" ? [] : vs.map((v, i) => code(v!, i)));
    sending.current = false; setBusy(false); if (failed(r)) setErr(r.error); else { if (r.name) keepOwn(token, r); set(r); }
  }
  const done = a.status !== "pending", got = verdicts(items.length, a.status, a.parts ?? []);
  return (<main className="cl" lang={lang}>{pick}<article className={"clc" + (a.status === "yes" ? " ok" : "")}>
    <p className="clf">{t("{0} finished this work for you to check", who)}</p>
    <h1>{p.project}</h1>
    {p.delivery.where && <p className="hwhere">{linked(p.delivery.where)}</p>}
    <h2 className="asec ok">{t("Finished work")} <b>{items.length}</b></h2>
    {!each || done ? <ul className="alines">{items.map((x, i) => <li key={i} className="as"><span>{L(x)}{done && got[i] && <small>{t(CHOICE.find(c => c[0] === got[i])![1])}</small>}</span></li>)}</ul>
      : <div className="hchk">{items.map((x, i) => <fieldset key={i}><legend>{L(x)}</legend><div>{CHOICE.map(([v, l]) => <label key={v}><input type="radio" name={"h" + i} checked={vs[i] === v} onChange={() => setVs(o => o.map((y, j) => (j === i ? v : y)))} /><span>{t(l)}</span></label>)}</div></fieldset>)}</div>}
    {hints}
    {done ? <div className={"cld " + a.status} role="status">{a.name && <span className="sign">{a.name}</span>}<b>{t(a.status === "yes" ? "You accepted this work on {0}" : a.status === "partial" ? "You accepted a part of this work" : "You sent this work back", when(a.answered_at))}</b>{a.note && <q>{a.note}</q>}<p>{t("{0} can see your answer. You can close this page.", who)}</p></div>
      : <div className="cla">
        {each && <><label htmlFor="hx">{t("What is missing or wrong?")}</label><textarea id="hx" rows={3} maxLength={1000} value={note} onChange={e => setNote(e.target.value)} /></>}
        <label htmlFor="hn">{t("Your name")}</label><input id="hn" ref={nameBox} aria-invalid={err === "Type your name first." || undefined} aria-describedby={err ? "herr" : undefined} value={name} maxLength={80} autoComplete="name" onChange={e => setName(e.target.value)} placeholder={t("Type your full name")} />
        <p className="qhint">{t("This is only about the finished work. It does not change the agreement, and it does not say that anything was paid.")}</p>
        <p className="qhint">{t("Anyone with this link can see the finished work and your answer to each part. Your name and your note are shown only to the person who sent it.")}</p>
        {err && <p className="ferr" id="herr" role="alert">{t(err)}</p>}
        <div className="clb"><button className="btn primary" disabled={busy} onClick={() => void send(!each)}>{t(busy ? "Sending…" : each ? "Send my answer" : "I accept all of this work")}</button>
          {each && <button className="btn ghost" disabled={busy} onClick={() => { setEach(false); setErr(""); }}>{t("Back")}</button>}</div>
        {!each && <div className="clmore"><button className="link" onClick={() => { setEach(true); setErr(""); }}>{t("Check it item by item, or ask for a change")}</button></div>}
      </div>}
  </article><p className="clfoot">{t("Made with BriefReady")}</p></main>);
}
