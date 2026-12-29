import { thing } from "../details";
import { useEffect, useRef, useState } from "react";
import { LANGS, say, turned, type Lang } from "../lang";
import LangPick, { useLines } from "../lang/LangPick";
import { linesOf, type Agreement } from "./agreement";
import { answerLink, failed, keepOwn, readLink, withOwn, when, type Answer, type Part } from "./links";
import type { HandPayload } from "../deal/handin";
import HandinPage from "./HandinPage";
import { pointsOf, split } from "./parts";
import { Added, Agreed, ChangeBox, Terms } from "./Sections";

/** Drag to the end to agree. Enter or Space does the same, for people who cannot drag. */
function SlideYes({ onYes, busy, lang }: { onYes: () => boolean; busy: boolean; lang: Lang }) {
  const track = useRef<HTMLDivElement>(null), from = useRef<number | null>(null);
  const [x, setX] = useState(0);
  const span = () => (track.current?.clientWidth ?? 300) - 64;
  const end = () => { if (from.current === null) return; from.current = null; setX(x > span() * 0.85 && onYes() ? span() : 0); }; // back to the start unless the answer is really being sent
  useEffect(() => { if (!busy) setX(0); }, [busy]);
  return (<div className={"slide" + (busy ? " busy" : from.current !== null ? " drag" : "")} ref={track} style={{ ["--p" as string]: Math.min(1, x / span()) }}>
    <i className="slf" aria-hidden="true" style={{ transform: `translateX(${x + 59}px)` }} />
    <span aria-hidden="true">{say(lang, busy ? "Saving your answer…" : "Slide to say yes")}</span>
    <button aria-label={say(lang, "Say yes to this agreement")} disabled={busy} style={{ transform: `translateX(${x}px)`, transition: from.current === null ? undefined : "none" }}
      onPointerDown={e => { if (busy) return; from.current = e.clientX - x; e.currentTarget.setPointerCapture(e.pointerId); }}
      onPointerMove={e => { if (from.current !== null) setX(Math.max(0, Math.min(span(), e.clientX - from.current))); }}
      onPointerUp={end} onPointerCancel={() => { from.current = null; setX(0); }}
      onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (!busy && !e.repeat) onYes(); } }}>{busy ? <i className="spin" aria-hidden="true" /> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>}</button>
  </div>);
}

/** What the client sees. It needs no account and shows only the agreement. */
export default function ClientPage({ token }: { token: string }) {
  const [a, setA] = useState<Answer | null | "loading" | { error: string }>("loading");
  const [name, setName] = useState(""), [note, setNote] = useState(""), [ask, setAsk] = useState<false | "change" | "partial">(false), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const nameBox = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<Lang | null>(null);
  const loadIt = () => { setA("loading"); void readLink(token).then(r => setA(r && !failed(r) ? withOwn(token, r) : r)); };
  const got = a && typeof a === "object" && "payload" in a ? a.payload : null;
  /** The same kind of link can also ask about finished work. That page says nothing about the agreement. */
  const work = got && "delivery" in got ? (got as unknown as HandPayload) : undefined;
  const lang: Lang = picked ?? LANGS.find(l => l.id === got?.lang)?.id ?? "en";
  const t = (en: string, ...x: (string | number)[]) => say(lang, en, ...x);
  const { line: inLang, byAi, loading, left, some } = useLines("approvals", token, lang, work ? work.own : got ? linesOf(got) : []);
  const line = (x: string) => (lang === "en" ? turned(x) : inLang(x));
  /** A line of the agreement. A dot marks the ones the AI translated. */
  const L = (x: string) => <>{line(x)}{byAi(x) && <i className="aid" title={x}>•</i>}</>;
  useEffect(() => { document.documentElement.lang = lang; document.title = say(lang, work ? "Check the finished work" : "Approve the agreement"); }, [lang, !!work]);
  useEffect(() => { loadIt(); }, [token]); // eslint-disable-line react-hooks/exhaustive-deps
  const [parts, setParts] = useState<Part[]>([]), [sure, setSure] = useState(false);
  /** Returns false when something is still missing and nothing was sent. */
  const send = (status: "yes" | "change" | "no" | "partial"): boolean => {
    setErr("");
    if (name.trim().length < 2) { setErr("Type your name first."); nameBox.current?.focus(); return false; }
    if (status === "change" && note.trim().length < 3) { setErr("Write what you would like to change."); return false; }
    if (status === "partial" && !parts.length) { setErr("Tick what you agree with."); return false; }
    // A yes to everything is one clear step of its own, never the sum of many ticks.
    if (status === "partial" && got && !split(got, parts).no.length) { setErr("You ticked everything. Go back and slide to say yes to the whole agreement."); return false; }
    void post(status); return true;
  };
  const sending = useRef(false);
  const post = async (status: "yes" | "change" | "no" | "partial") => {
    // One answer at a time: a second tap while the first is being saved must not send it again.
    if (sending.current) return; sending.current = true;
    setBusy(true); const r = await answerLink(token, status, name, status === "yes" || status === "no" ? "" : note, status === "partial" ? parts : []); setBusy(false); sending.current = false;
    if (failed(r)) return setErr(r.error);
    if (r.name) keepOwn(token, r); setA(r);
  };
  const plain = (title: string, text: string, retry = false) => <main className="cl" lang={lang}><LangPick lang={lang} pick={setPicked} /><div className="clc clp"><h1>{t(title)}</h1><p>{t(text)}</p>{retry && <button className="btn primary" onClick={loadIt}>{t("Try again")}</button>}</div></main>;
  if (a === "loading") return <main className="cl"><div className="clc clp" role="status"><p>{t("Opening…")}</p></div></main>;
  if (a === null) return plain("This link does not work", "It may be mistyped or too old. Ask the person who sent it for a new one.");
  if (failed(a)) return plain("Could not open the page", a.error === "off" ? "Approval links are not switched on yet." : "Check your internet and try again.", true);
  if (a.status === "withdrawn" || !a.payload) return plain("This link was replaced", "The person who sent it has cancelled it or made a newer one. Ask them for the latest link.");
  if (work) return <HandinPage token={token} a={a} p={work} set={setA} t={t} L={L} lang={lang} pick={<LangPick lang={lang} pick={setPicked} />} hints={<>{loading && <p className="qhint">{t("Translating…")}</p>}{some ? <p className="qhint">{t("Lines marked with a dot were translated by AI. The English wording counts.")}</p> : lang !== "en" && <p className="qhint">{t("The English wording is the one that counts. You can switch to English at the top.")}</p>}{left && <p className="qhint">{t("Some lines could not be translated, so they are shown as written.")}</p>}</>} />;
  const p: Agreement = a.payload, yes = a.status === "yes", who = p.from || t("Someone you work with");
  const n = p.confirmed.length + p.provides.length + (p.limits?.length ?? 0), c = p.change, sayIt = { t, L };
  const back = <button className="btn ghost" disabled={busy} onClick={() => { setAsk(false); setErr(""); }}>{t("Back")}</button>;
  const points = pointsOf(p), groups = [...new Set(points.map(x => x.group))];
  /** The whole agreement. For a change it is one tap away, because the change is what the client decides on. */
  const all = <>
    {(p.price || p.date) && <div className="clm">{p.price && <div><small>{t(p.added?.length && p.total ? "Total" : "Price")}</small><b>{line(p.added?.length && p.total ? p.total : p.price)}</b></div>}{p.date && <div><small>{t("Ready by")}</small><b>{line(p.date)}</b></div>}</div>}
    <Added a={p} say={sayIt} />
    <h2 className="asec ok">{t("What you will get")} <b>{n}</b></h2>
    <ul className="alines"><Agreed a={p} say={sayIt} provides={x => (lang === "en" ? <>You provide: {L(thing(x))}</> : <>{t("You provide: {0}", "")}{L(x)}</>)} /></ul>
    <Terms a={p} say={sayIt} />
    {p.assumed.length > 0 && <><h2 className="asec am">{t("Assumed, unless you say otherwise")} <b>{p.assumed.length}</b></h2><ul className="alines">{p.assumed.map((x, i) => <li key={i} className="as"><span>{L(x.label)}<small>{L(x.text)}</small></span></li>)}</ul></>}
    {p.open.length > 0 && <><h2 className="asec op">{t("Still open")} <b>{p.open.length}</b></h2><ul className="alines">{p.open.map((x, i) => <li key={i} className="as"><span>{L(x.text)}<small>{L(x.note)}</small></span></li>)}</ul></>}
  </>;
  return (<main className="cl" lang={lang}><LangPick lang={lang} pick={setPicked} /><article className={"clc" + (yes ? " ok" : "")}>
    {yes && <span className="stamp" aria-hidden="true">{t("Approved")}</span>}
    <p className="clf">{t(c ? "{0} sent you a change to approve" : "{0} sent you this to approve", who)}{loading ? ". " + t("Translating…") : ""}</p>
    <h1>{p.project}</h1>
    {c ? <><ChangeBox c={c} say={sayIt} /><details className="clall"><summary>{t("See the full agreement with this change")}</summary>{all}</details></> : all}
    {some ? <p className="qhint">{t("Lines marked with a dot were translated by AI. The English wording counts.")}</p> : lang !== "en" && <p className="qhint">{t("The English wording is the one that counts. You can switch to English at the top.")}</p>}{left && <p className="qhint">{t("Some lines could not be translated, so they are shown as written.")}</p>}
    {a.status !== "pending" ? <div className={"cld " + a.status} role="status">{(yes || a.status === "partial") && <svg className="qok sm" viewBox="0 0 64 64" aria-hidden="true"><path d="M14 34l12 12 24-28" /></svg>}{yes ? <>{a.name && <span className="sign">{a.name}</span>}<b>{t("You said yes on {0}", when(a.answered_at))}</b><p>{t("{0} can see your answer. You can close this page.", who)}</p></>
      : a.status === "no" ? <>{a.name && <span className="sign">{a.name}</span>}<b>{t("You kept the original plan")}</b><p>{t("Nothing changes. {0} can see your answer.", who)}</p></>
      : a.status === "partial" ? <>{a.name && <span className="sign">{a.name}</span>}<b>{t("You agreed to a part of it")}</b><ul className="ptl">{split(p, a.parts ?? []).yes.map(x => <li key={x.key}>{L(x.text)}</li>)}</ul>{a.note && <q>{a.note}</q>}<p>{t("{0} will update the agreement and send you a new link.", who)}</p></>
      : <><b>{t("Your change request was sent")}</b>{a.note && <q>{a.note}</q>}<p>{t("{0} will update the agreement and send you a new link.", who)}</p></>}</div>
    : <div className="cla">
      <label htmlFor="cn">{t("Your name")}</label><input id="cn" ref={nameBox} aria-invalid={err === "Type your name first." || undefined} aria-describedby={err ? "cerr" : undefined} value={name} maxLength={80} autoComplete="name" onChange={e => setName(e.target.value)} placeholder={t("Type your full name")} />
      {ask === "partial" && <fieldset className="clparts"><legend>{t("What do you agree with?")}</legend><p className="qhint">{t("What you do not tick stays open.")}</p>{groups.map(g => <div key={g} role="group" aria-label={t(g)}><b className="ptt">{t(g)}</b>{points.filter(x => x.group === g).map(x => <label key={x.key}><input type="checkbox" checked={parts.includes(x.key)} onChange={e => setParts(ps => (e.target.checked ? [...ps, x.key] : ps.filter(k => k !== x.key)))} /><span>{lang === "en" && x.group === "What you provide" ? thing(x.text) : line(x.text)}{x.more && <small>{line(x.more)}</small>}</span></label>)}</div>)}</fieldset>}
      {ask && <><label htmlFor="cx">{t("What should change?")}</label><textarea id="cx" rows={ask === "partial" ? 2 : 4} maxLength={1000} value={note} onChange={e => setNote(e.target.value)} autoFocus={ask === "change"} placeholder={t("For example: I also need a gallery page")} /></>}
      <p className="qhint">{t("Anyone with this link can see the agreement and whether it was answered. Your name and your note are shown only to the person who sent it.")}</p>
      {err && <p className="ferr" id="cerr" role="alert">{t(err)}</p>}
      {ask ? <div className="clb"><button className="btn primary" disabled={busy} onClick={() => send(ask)}>{t(busy ? "Sending…" : ask === "partial" ? "Send my answer" : "Send my change")}</button>{back}</div>
        : sure ? <div className="clb"><button className="btn primary" disabled={busy} onClick={() => send("no")}>{t(busy ? "Sending…" : "Yes, keep the original plan")}</button><button className="btn ghost" onClick={() => setSure(false)}>{t("Back")}</button></div>
        : <><SlideYes lang={lang} busy={busy} onYes={() => send("yes")} /><div className="clmore"><button className="link" onClick={() => { setAsk("change"); setErr(""); }}>{t("Ask for a change")}</button>
          {c ? <button className="link" onClick={() => { setSure(true); setErr(""); }}>{t("Keep the original plan")}</button> : points.length > 1 && <button className="link" onClick={() => { setAsk("partial"); setErr(""); }}>{t("Agree to a part of it")}</button>}</div></>}
    </div>}
  </article><p className="clfoot">{t("Made with BriefReady")}</p></main>);
}
