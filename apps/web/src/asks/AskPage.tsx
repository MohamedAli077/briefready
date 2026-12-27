import { useEffect, useRef, useState } from "react";
import { dateIn, LANGS, say, type Lang } from "../lang";
import LangPick, { useLines } from "../lang/LangPick";
import { answerAsk, EXTRA, problem, readAsk, type AskPayload, type AskState } from "./links";
import { HALF } from "./options";
import type { Asked, Given } from "./reply";

/** An answer while it is being filled in. Picks are kept in English, so changing the language keeps them. */
interface Draft { picks: string[]; text: string; amount: string; date: string; unsure: boolean }
interface Kept { at: number; lang: Lang; name: string; extra: string; drafts: Record<string, Draft> }
const EMPTY: Draft = { picks: [], text: "", amount: "", date: "", unsure: false };
const KEY = "briefready.answers.";
const load = (token: string): Kept | null => { try { const k = JSON.parse(localStorage.getItem(KEY + token) ?? "null") as Kept | null; return k && typeof k.drafts === "object" && k.drafts ? k : null; } catch { return null; } };
const keep = (token: string, k: Kept | null) => { try { if (k) localStorage.setItem(KEY + token, JSON.stringify(k)); else localStorage.removeItem(KEY + token); } catch { /* private mode: the answers stay on the page */ } };

const filled = (d?: Draft) => !!d && (d.unsure || d.picks.length > 0 || !!d.text.trim() || +d.amount > 0 || !!d.date);
const rupees = (s: string) => "₹" + Number(s).toLocaleString("en-IN");
const day = (iso: string, lang: Lang) => { const [y, m, d] = iso.split("-").map(Number); return dateIn(new Date(y, m - 1, d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }), lang) ?? iso; };
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const later = (n: number, unit: "day" | "month") => { const d = new Date(); if (unit === "day") d.setDate(d.getDate() + n); else d.setMonth(d.getMonth() + n); return iso(d); };
const isDate = (s: string) => /^20\d\d-\d\d-\d\d$/.test(s);

/** The client's page for the open questions: one question at a time, big things to tap, no account. */
export default function AskPage({ token }: { token: string }) {
  const [s, setS] = useState<AskState | "loading" | "none" | { failed: number }>("loading");
  const saved = useRef(load(token));
  const [lang, setLang] = useState<Lang>(saved.current?.lang ?? "en");
  const [drafts, setDrafts] = useState<Record<string, Draft>>(saved.current?.drafts ?? {});
  const [name, setName] = useState(saved.current?.name ?? ""), [extra, setExtra] = useState(saved.current?.extra ?? "");
  const [at, setAt] = useState(-1); // -1 is the start, qs.length is the check page
  const [back, setBack] = useState(false); // opened from the check page, so go back there
  const [busy, setBusy] = useState(false), [err, setErr] = useState(""), [sent, setSent] = useState(false);
  const nameBox = useRef<HTMLInputElement>(null), head = useRef<HTMLHeadingElement>(null), typed = useRef<HTMLTextAreaElement>(null);
  const hop = useRef<ReturnType<typeof setTimeout>>();
  const t = (en: string, ...a: (string | number)[]) => say(lang, en, ...a);

  const open = () => {
    setS("loading");
    void readAsk(token).then(r => {
      if (!r.ok) return setS(r.status === 404 ? "none" : { failed: r.status });
      setS(r.data);
      if (!saved.current && LANGS.some(l => l.id === r.data.payload?.lang)) setLang(r.data.payload!.lang);
    });
  };
  useEffect(open, [token]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { document.documentElement.lang = lang; document.title = say(lang, "Answer a few questions"); }, [lang]);
  const p: AskPayload | null = typeof s === "object" && "status" in s ? s.payload : null, qs = p?.questions ?? [];
  const { line, byAi, loading, left } = useLines("asks", token, lang, qs.map(q => q.text));
  const started = Object.values(drafts).some(filled);
  useEffect(() => { if (!sent && (started || name || extra)) keep(token, { at: Date.now(), lang, name, extra, drafts }); }, [lang, name, extra, drafts, sent]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (at >= 0) { head.current?.focus({ preventScroll: true }); window.scrollTo(0, 0); } }, [at]);
  useEffect(() => () => clearTimeout(hop.current), []);

  /** Which way the client is going, so the next question comes in from that side. */
  const way = useRef({ at: -1, dir: 1 }); if (way.current.at !== at) way.current = { at, dir: at > way.current.at ? 1 : -1 };
  const go = (n: number) => { clearTimeout(hop.current); setErr(""); if (n >= qs.length) setBack(false); setAt(back && n < qs.length && n > at ? qs.length : Math.max(-1, Math.min(qs.length, n))); if (back) setBack(false); };
  const put = (q: Asked, d: Partial<Draft>) => setDrafts(x => ({ ...x, [q.id]: { ...EMPTY, ...x[q.id], unsure: false, ...d } }));
  /** An answer as the client sees it. This is also exactly what is sent. */
  const given = (q: Asked, d: Draft): Given => ({ id: q.id, unsure: d.unsure, text: d.text.trim(), picks: d.unsure ? [] : [...(+d.amount > 0 ? [rupees(d.amount)] : []), ...(isDate(d.date) ? [day(d.date, lang)] : []), ...d.picks.map(x => t(x))] });
  const shown = (q: Asked) => { const d = drafts[q.id]; if (!filled(d)) return ""; if (d.unsure) return t("Not sure yet"); const g = given(q, d); return [g.picks.join(", "), g.text].filter(Boolean).join(". "); };

  const send = async () => {
    if (busy) return; setErr("");
    const answers = qs.filter(q => filled(drafts[q.id])).map(q => given(q, drafts[q.id]));
    if (extra.trim()) answers.push({ id: EXTRA, picks: [], text: extra.trim(), unsure: false });
    if (!answers.length) return setErr("Answer at least one question first.");
    if (name.trim().length < 2) { setErr("Type your name first."); nameBox.current?.focus(); return; }
    setBusy(true); const r = await answerAsk(token, { name: name.trim(), lang, answers }); setBusy(false);
    if (r.ok) { setSent(true); keep(token, null); window.scrollTo(0, 0); return; }
    // Sent twice (a second tap, or another phone) or replaced: show what is true now.
    if (r.status === 409) return open();
    setErr(problem(r.status));
  };

  const page = (body: React.ReactNode, foot = true) => (<main className="cl qp" lang={lang}><LangPick lang={lang} pick={setLang} />{body}{foot && <p className="clfoot">{t("Made with BriefReady")}</p>}</main>);
  const plain = (title: string, text: string, retry = false) => page(<div className="clc clp"><h1>{t(title)}</h1><p>{t(text)}</p>{retry && <button className="btn primary" onClick={open}>{t("Try again")}</button>}</div>);
  if (s === "loading") return page(<div className="clc clp" role="status"><p>{t("Opening…")}</p></div>);
  if (s === "none") return plain("This link does not work", "It may be mistyped or too old. Ask the person who sent it for a new one.");
  if ("failed" in s) return plain("Could not open the page", problem(s.failed), true);
  if (s.status === "withdrawn" || !p) return plain("This link was replaced", "The person who sent it has cancelled it or made a newer one. Ask them for the latest link.");
  const who = p.sender.trim() || t("Someone you work with");
  if (sent || s.status === "done") return page(<div className="clc clp" role="status">
    <svg className="qok" viewBox="0 0 64 64" aria-hidden="true"><path d="M14 34l12 12 24-28" /></svg>
    <h1>{t(sent ? "Thank you. Your answers are sent." : "These questions were already answered")}</h1><p>{t("{0} can see them now. You can close this page.", who)}</p>{sent && <p>{t("Next you will get a short agreement to check and approve.")}</p>}</div>);

  if (at < 0) return page(<div className="clc qstart">
    <p className="clf">{p.project}</p>
    <h1>{qs.length === 1 ? t("{0} has one question about your project", who) : t("{0} has {1} questions about your project", who, qs.length)}</h1>
    <p>{t("Tap an answer or type your own. No account needed.")}</p>
    <button className="btn primary qbig" onClick={() => { const n = qs.findIndex(q => !filled(drafts[q.id])); setAt(started ? (n < 0 ? qs.length : n) : 0); }}>{t(started ? "Continue where you stopped" : "Start")}</button>
    <small>{t("Your answers are saved on this phone until you send them.")}</small>
  </div>);

  if (at >= qs.length) return page(<div className="clc">
    <h1 ref={head} tabIndex={-1}>{t("Check your answers")}</h1><p className="clf">{t("Tap one to change it.")}</p>
    <ul className="qsum">{qs.map((q, i) => { const a = shown(q); return <li key={q.id}><button onClick={() => { setAt(i); setBack(true); setErr(""); }}><span>{line(q.text)}</span><b className={a ? "" : "no"}>{a || t("Not answered")}</b></button></li>; })}</ul>
    <form className="cla" onSubmit={e => { e.preventDefault(); void send(); }}>
      <label htmlFor="qx">{t("Anything else to add? (optional)")}</label><textarea id="qx" rows={2} maxLength={1000} value={extra} onChange={e => setExtra(e.target.value)} />
      <label htmlFor="qn">{t("Your name")}</label><input id="qn" ref={nameBox} value={name} maxLength={80} autoComplete="name" onChange={e => setName(e.target.value)} placeholder={t("Type your full name")} />
      {err && <p className="ferr" role="alert">{t(err)}</p>}
      <button className="btn primary qbig" disabled={busy}>{t(busy ? "Sending…" : "Send my answers")}</button>
    </form>
  </div>);

  const q = qs[at], d = drafts[q.id] ?? EMPTY, opts = q.options ?? [], ok = filled(d);
  const single = (x: string) => {
    put(q, { picks: [x], amount: "", date: "" });
    // Most choices finish the answer. A few need one more word, so the box to type in is offered instead.
    clearTimeout(hop.current);
    if (HALF.has(x)) typed.current?.focus(); else hop.current = setTimeout(() => go(at + 1), 320);
  };
  return page(<div className="clc qone" key={q.id} data-dir={way.current.dir}>
    <div className="qbar" role="progressbar" aria-valuemin={0} aria-valuemax={qs.length} aria-valuenow={at + 1} aria-label={t("Question {0} of {1}", at + 1, qs.length)}>{qs.map((x, i) => <i key={x.id} className={i === at ? "on" : filled(drafts[x.id]) ? "ok" : ""} />)}</div>
    <p className="clf">{t("Question {0} of {1}", at + 1, qs.length)}{loading ? ". " + t("Translating…") : ""}</p>
    <h1 ref={head} tabIndex={-1}>{line(q.text)}</h1>
    {byAi(q.text) ? <p className="qorig" lang="en">{q.text}</p> : lang !== "en" && <p className="qhint">{t("The English wording is the one that counts. You can switch to English at the top.")}</p>}
    {q.kind === "money" && <label className="qmoney"><span>₹</span><input inputMode="numeric" aria-label={t("Amount in rupees")} value={d.amount ? Number(d.amount).toLocaleString("en-IN") : ""} onChange={e => put(q, { amount: e.target.value.replace(/\D/g, "").replace(/^0+/, "").slice(0, 9), picks: [], text: "" })} placeholder="25,000" /></label>}
    {q.kind === "date" && <><div className="qopts">{([["In 2 weeks", later(14, "day")], ["In 1 month", later(1, "month")], ["In 2 months", later(2, "month")]] as const).map(([l, v]) => <button key={l} aria-pressed={d.date === v} onClick={() => put(q, { date: v, text: "" })}>{t(l)}<small>{day(v, lang)}</small></button>)}</div>
      <label className="qdate">{t("Pick a date")}<input type="date" min={iso(new Date())} max={later(60, "month")} value={d.date} onChange={e => put(q, { date: e.target.value, text: "" })} /></label></>}
    {opts.length > 0 && <>{q.kind === "many" && <p className="qhint">{t("Pick as many as you like.")}</p>}
      <div className={"qopts" + (q.kind === "many" ? " many" : "")} role="group" aria-label={line(q.text)}>{opts.map(x => { const on = d.picks.includes(x); return <button key={x} aria-pressed={on} onClick={() => (q.kind === "many" ? put(q, { picks: on ? d.picks.filter(y => y !== x) : [...d.picks, x] }) : single(x))}>{t(x)}</button>; })}</div></>}
    <textarea ref={typed} className="qtext" rows={opts.length || q.kind === "money" || q.kind === "date" ? 1 : 3} maxLength={500} value={d.text} aria-label={t("Type your answer")} placeholder={t(opts.length || q.kind !== "text" ? "Or type your own answer" : "Type your answer")}
      onChange={e => { clearTimeout(hop.current); put(q, { text: e.target.value, ...(q.kind === "money" || q.kind === "date" ? { amount: "", date: "" } : {}) }); }} />
    <button className="qun" aria-pressed={d.unsure} onClick={() => { setDrafts(x => ({ ...x, [q.id]: { ...EMPTY, unsure: true } })); clearTimeout(hop.current); hop.current = setTimeout(() => go(at + 1), 320); }}>{t("I’m not sure yet")}</button>
    {left && <p className="qhint">{t("Some lines could not be translated, so they are shown as written.")}</p>}
    <div className="qnav"><button className="btn ghost" onClick={() => go(at - 1)}>{t("Back")}</button><button className={"btn qgo" + (ok ? " primary" : "")} onClick={() => go(at + 1)}>{t(ok ? "Next" : "Skip")}</button></div>
  </div>);
}
