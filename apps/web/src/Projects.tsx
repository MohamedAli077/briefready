import { useEffect, useMemo, useRef, useState } from "react";
import { DEMO_TAG, isDemo, type Project } from "./store";
import { askFor } from "./questions";
import { fullText, isConflict, SEP, STATUS_WORD } from "./details";
import type { Requirement } from "./types";
import { agreementOf } from "./approval/agreement";
import { active, bookOf } from "./deal/book";
import { analyze, questionsFor, TYPES } from "./analyze";
const TYPE_LABEL: Record<string, string> = Object.fromEntries(TYPES.map(([k, l]) => [k, l]));
import { contextOf } from "./when";
import { clientText, guessMe, isChat, parseChat } from "./chat";
import { openOver, returning, toMessageBox } from "./nav";
import { Dots, Eye, Spark } from "./icons";
import Account, { useMail } from "./Account";
import Backups from "./Backups";
import Finances from "./Finances";
import Rail from "./Rail";
import { clientColor } from "./colors";
import Composer, { type ComposerProps } from "./Composer";
import { projectName, looksLikeSentence } from "./names";

type Stage = "open" | "ready" | "approved";
type Filter = "all" | Stage;
/** Where to land in a project: a small tab, or one point. */
export interface Place { part?: string; point?: string }
/** The filter and the search stay as they were while someone goes into a project and back. Only in memory, and per list. */
const kept = new Map<string, { f: Filter; q: string }>();
let demoSeen = false, demoFolded = false;
const stageOf = (p: Project): Stage => (p.signed ? "approved" : p.score >= 75 ? "ready" : "open");
const TAB: Record<Filter, string> = { all: "All", open: "Waiting", ready: "Nearly ready", approved: "Approved" };

interface View { p: Project; title: string; kind: string; who: string; bubbles: { text: string; at?: string; reply?: boolean }[]; reqs: Requirement[]; ask: Map<string, string>; last: string }

/** Re-reads a saved project with the built-in rules, so the dashboard can show its decisions without opening it. */
function read(p: Project): View {
  let text = p.raw, who = p.name.split(/[,·]/)[0].trim() || "Client";
  let bubbles: View["bubbles"] = [], ctx = {};
  if (isChat(p.raw)) {
    const msgs = parseChat(p.raw); const me = p.me || guessMe(msgs);
    const ct = clientText(msgs, { me, exclude: p.exclude, from: p.from, max: 20000 });
    ctx = contextOf(msgs, ct.spans, ct.doubts); text = ct.text; who = ct.spans[0]?.msg.sender ?? who;
    bubbles = ct.spans.map(s => ({ text: s.msg.text, at: `${s.msg.date === ct.spans[ct.spans.length - 1]?.msg.date ? "" : s.msg.date + " · "}${s.msg.time}` }));
  } else bubbles = p.raw.split(/\n{2,}/).map(t => ({ text: t.trim() })).filter(b => b.text);
  bubbles = bubbles.concat(p.replies.map(r => ({ text: r, reply: true })));
  const combined = text + p.replies.map(r => SEP + r).join("");
  const a = analyze(combined, text.length + (p.replies.length ? SEP.length - 1 : 0), p.typeOv, ctx);
  const reqs = p.reqs ?? (p.signed?.reqs?.length ? p.signed.reqs : a.reqs); // the same findings the project page opens with
  const client = isChat(p.raw) ? who.replace(/\s+(client|customer)$/i, "") : undefined;
  const title = looksLikeSentence(p.name) ? projectName(text, a.projectType, client) : p.name;
  const kind = TYPE_LABEL[a.projectType] ?? "Project";
  return { p, title, kind, who, bubbles, reqs, ask: new Map(questionsFor(reqs, a.projectType).map(q => [q.id.slice(2), q.text])), last: bubbles[bubbles.length - 1]?.text ?? "" };
}

/** Wraps the client's vague phrases in a highlight. */
function Marked({ text, reqs, pick }: { text: string; reqs: Requirement[]; pick?: (id: string) => void }) {
  const words = [...new Set(reqs.filter(r => r.status === "Unclear" && r.evidence && r.evidence.length < 40).map(r => r.evidence!.trim()))].sort((a, b) => b.length - a.length);
  if (!words.length) return <>{text}</>;
  const re = new RegExp("(" + words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")", "gi");
  return <>{text.split(re).map((part, i) => {
    if (i % 2 === 0) return <span key={i}>{part}</span>;
    const r = pick && reqs.find(x => x.status === "Unclear" && x.evidence?.trim().toLowerCase() === part.toLowerCase());
    return r ? <mark key={i} role="button" tabIndex={0} title="See what is unclear about it" onClick={() => pick(r.id)} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(r.id); } }}>{part}</mark> : <mark key={i}>{part}</mark>;
  })}</>;
}

function ago(t: number) {
  const m = Math.round((Date.now() - t) / 60000);
  if (m < 60) return m < 1 ? "now" : `${m}m`;
  const h = Math.round(m / 60); if (h < 24) return `${h}h`;
  const d = Math.round(h / 24); return d < 7 ? `${d}d` : new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

/** A modal that closes on Escape, keeps Tab inside, and gives focus back when it closes. */
function Dialog({ label, onClose, children, side }: { label: string; onClose: () => void; children: React.ReactNode; side?: boolean }) {
  const box = useRef<HTMLDivElement>(null), close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    const items = () => [...box.current!.querySelectorAll<HTMLElement>("button:not(:disabled),input,select,textarea,a[href]")].filter(e => e.offsetParent !== null);
    if (!box.current!.contains(document.activeElement)) items()[0]?.focus();
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close.current();
      if (e.key !== "Tab") return;
      const f = items(), a = document.activeElement;
      if (e.shiftKey && a === f[0]) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && a === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    };
    window.addEventListener("keydown", k);
    const gone = openOver(() => close.current());
    return () => { window.removeEventListener("keydown", k); gone(); back?.focus?.({ preventScroll: true }); };
  }, []);
  return <div className={"cpanel" + (side ? " side2" : "")} role="dialog" aria-modal="true" aria-label={label} onMouseDown={e => e.target === e.currentTarget && onClose()}><div className="cbox" ref={box}>{children}</div></div>;
}

/** One client in the list, like a chat: who, their last words, how far the agreement is. */
function Row({ v, open, peek, answered, rename, save, remove }: { v: View; open: () => void; peek: () => void; answered: boolean; rename: () => void; save: () => void; remove: () => void }) {
  const st = stageOf(v.p), gaps = v.reqs.filter(r => r.status !== "Confirmed").length, done = v.reqs.length - gaps;
  const deal = bookOf(v.p.book), a = active(deal)?.agreement ?? agreementOf(v.reqs, "", "", "", deal.deal), price = a.total || a.price;
  const tag = answered ? "New answers" : st === "approved" ? "Approved" : st === "ready" ? "Nearly ready" : `${gaps} still open`;
  return (<li className="crow" style={{ ["--h" as string]: clientColor(v.title) }}>
    <button className="crb" onClick={open} aria-label={`Open ${v.title}, ${tag}`}>
      <span className="crav" aria-hidden="true">{v.title[0]?.toUpperCase()}</span>
      <span className="crt"><b>{v.title}{isDemo(v.p.raw) && <em className="tagd">Sample</em>}</b><span><Marked text={v.last} reqs={v.reqs} /></span></span>
      <span className="crp"><i><i style={{ width: `${v.reqs.length ? (done / v.reqs.length) * 100 : 0}%` }} /></i><small>{done} of {v.reqs.length} settled</small></span>
      <strong className={price ? "" : "np"}>{price || "No price yet"}</strong>
      <span className="cre"><time>{ago(v.p.updated)}</time><span className={"crs " + (answered ? "new" : st)}>{tag}</span></span>
    </button>
    <button className="rbtn qlook" onClick={peek} aria-label={`Quick look at ${v.title}`} title="Quick look"><Eye /><span>Quick look</span></button>
    <details className="exp more rowm" onToggle={e => e.currentTarget.open && e.currentTarget.querySelector(".menu")?.scrollIntoView({ block: "nearest" })}><summary aria-label={`Actions for ${v.title}`}><Dots /></summary><div className="menu" onClick={e => e.currentTarget.parentElement?.removeAttribute("open")}>
      <button onClick={open}>Open project</button><button onClick={peek}>Quick look</button><button onClick={rename}>Rename</button><button onClick={save}>Download a copy</button><button className="danger" onClick={remove}>Delete project</button></div></details>
  </li>);
}

const Failed = ({ on, retry, some }: { on: boolean; retry: () => void; some: boolean }) => (on ? <div className="ibar warn" role="alert"><p>Could not reach your account. {some ? "Showing the copies saved on this device." : "Your projects are safe online."}</p><button className="rbtn" onClick={retry}>Try again</button></div> : null);
const STEPS = ["Read", "Ask", "Approve", "Track"];

export default function Projects({ page, go, demo, guest, temporary, answered, email, verified, restore, projects, load, retry, onTour, device, removeHere, addDevice, open, remove, rename, exportOne, signOut, exportAll, importFile, composer, theme, toggleTheme }: {
  /** The list of clients, or the money of all of them. */ page: "clients" | "money"; go: (p: "clients" | "money") => void; /** Set in the demo workspace, which has no account. */ demo?: { reset: () => void; exit: () => void }; /** Set for someone without an account: the projects of this browser. */ guest?: { signIn: () => void; home: () => void; demo: () => void };
  /** The server may be cleared at a restart. */ temporary: boolean; answered: Set<string>; email: string; verified: boolean; restore: (id: string, day: string) => Promise<boolean>; projects: Project[]; onTour: () => void; load: "loading" | "ready" | "error"; retry: () => void; device: Project[]; removeHere: (id: string) => void; addDevice: (ids: string[]) => Promise<void>; open: (id: string, step?: string, to?: Place) => void; remove: (p: Project) => void; rename: (p: Project, name: string) => void; exportOne: (p: Project) => void;
  signOut: () => void; exportAll: () => void; importFile: (f?: File) => void; composer: ComposerProps;
  theme: "light" | "dark"; toggleTheme: () => void; 
}) {
  const list0 = demo ? "demo" : guest ? "guest" : email, was = kept.get(list0);
  const [f, setF] = useState<Filter>(was?.f ?? "all");
  const [q, setQ] = useState(was?.q ?? "");
  useEffect(() => { kept.set(list0, { f, q }); }, [list0, f, q]);
  /** On a phone the four things to try come first only once. After that they are one tap away. */
  const [brief, setBrief] = useState(() => !!demo && (returning() ? demoFolded : demoSeen && !matchMedia("(min-width:821px)").matches));
  useEffect(() => { if (demo) demoFolded = brief; }, [brief]); // eslint-disable-line react-hooks/exhaustive-deps -- after Back the list must stand where it stood
  useEffect(() => (demo ? () => { demoSeen = true; } : undefined), []); // eslint-disable-line react-hooks/exhaustive-deps
  const again = () => { setF("all"); setQ(""); demo?.reset(); };
  const [sel, setSel] = useState<string | null>(null);
  const [composing, setComposing] = useState(false);
  const [pick, setPick] = useState<Set<string> | null>(null);
  const [backups, setBackups] = useState(false), mail = useMail();
  const [adding, setAdding] = useState(false);
  const views = useMemo(() => projects.map(read), [projects]);
  const counts = useMemo(() => { const c = { all: views.length, open: 0, ready: 0, approved: 0 }; views.forEach(v => c[stageOf(v.p)]++); return c; }, [views]);
  const list = views.filter(v => (f === "all" || stageOf(v.p) === f) && (v.title + " " + v.p.raw).toLowerCase().includes(q.trim().toLowerCase()));
  const cur = sel ? views.find(v => v.p.id === sel) : undefined;
  const loading = load === "loading", money = useMemo(() => views.map(v => ({ p: v.p, client: isChat(v.p.raw) ? v.who.replace(/\s+(client|customer)$/i, "") : v.title, project: v.title })), [views]);
  const empty = load === "ready" && projects.length === 0;

  const pane = cur && (() => {
    const st = stageOf(cur.p);
    const step = st === "approved" ? 3 : st === "ready" ? 2 : cur.p.replies.length ? 1 : 1;
    const done = cur.reqs.filter(r => r.status === "Confirmed");
    const openR = cur.reqs.filter(r => r.status !== "Confirmed").sort((a, b) => (a.status === b.status ? 0 : a.status === "Unclear" ? -1 : 1));
    const vagueN = openR.filter(r => r.status === "Unclear").length, missN = openR.length - vagueN;
    return (<div className="ipane" key={cur.p.id}>
      <header className="iph">
        <span className="iav big" style={{ background: clientColor(cur.title) }}>{cur.title[0]?.toUpperCase()}</span>
        <div className="ipt"><h2>{cur.title}</h2><p>{cur.kind} · {isChat(cur.p.raw) ? `WhatsApp chat with ${cur.who}` : "Pasted message"} · {cur.bubbles.filter(b => !b.reply).length} message{cur.bubbles.filter(b => !b.reply).length === 1 ? "" : "s"}{cur.p.replies.length ? ` · ${cur.p.replies.length} repl${cur.p.replies.length > 1 ? "ies" : "y"} added` : ""} · updated {ago(cur.p.updated) === "now" ? "just now" : ago(cur.p.updated).match(/^\d+[mhd]$/) ? ago(cur.p.updated) + " ago" : ago(cur.p.updated)}</p></div>
        <div className="ipa">
          {st === "open" && <button className="ib lime" onClick={() => open(cur.p.id, "2")}>Ask the client</button>}
          {st === "ready" && <button className="ib lime" onClick={() => open(cur.p.id, "3")}>Get approval</button>}
          <button className="ib dark" onClick={() => open(cur.p.id)}>Open project</button>
          <details className="exp more" onClick={e => e.stopPropagation()}><summary aria-label="More options"><Dots /></summary>
            <div className="menu" onClick={e => e.currentTarget.parentElement?.removeAttribute("open")}><button className="danger" onClick={() => remove(cur.p)}>Delete project</button></div></details>
        </div>
      </header>
      <ol className="track" aria-label="Project stage">{STEPS.map((s, i) => <li key={s} className={i < step ? "done" : i === step ? "now" : ""}><button disabled={i === 3 && st !== "approved"} title={i === 3 && st !== "approved" ? "Opens after the client says yes" : undefined} aria-current={i === step ? "step" : undefined} onClick={() => (i === 3 ? open(cur.p.id, "3", { part: "list" }) : open(cur.p.id, String(i + 1)))}><i />{s}</button></li>)}</ol>
      <section className="chat2">
        <div className="chl"><span>What the client said</span><span className="lg"><mark>vague</mark> words are highlighted. Choose one to see why</span></div>
        {cur.bubbles.slice(-4).map((b, i) => <div key={i} className={"bub" + (b.reply ? " rep" : "")} style={{ ["--i" as string]: i }}><Marked text={b.text} reqs={cur.reqs} pick={point => open(cur.p.id, "1", { part: "message", point })} />{(b.at || b.reply) && <small>{b.reply ? "Client reply" : b.at}</small>}</div>)}
        {cur.bubbles.length > 4 && <button className="more4" onClick={() => open(cur.p.id, "1", { part: "message" })}>+ {cur.bubbles.length - 4} earlier messages</button>}
      </section>
      <div className="cols2">
        <section className="lc"><h3>Decided <b>{done.length}</b></h3>
          {done.slice(0, 5).map(r => <button key={r.id} className="lr" onClick={() => open(cur.p.id, "1", { part: "agreed", point: r.id })}><span className="sti ok" aria-hidden="true">✓</span><span className="lrt">{fullText(r)}{r.evidence && <em>“{r.evidence.trim()}”</em>}</span></button>)}
          {done.length === 0 && <p className="none">Nothing confirmed yet.</p>}
          {done.length > 5 && <button className="lmore" onClick={() => open(cur.p.id, "1", { part: "agreed" })}>+ {done.length - 5} more</button>}
        </section>
        <section className="lc"><h3>{st === "approved" ? "Left open at approval" : "Still open"} <b className="o">{openR.length}</b>{openR.length > 0 && <small>{[vagueN && `${vagueN} vague`, missN && `${missN} missing`].filter(Boolean).join(", ")}</small>}</h3>
          {openR.slice(0, 5).map(r => { const q = isConflict(r) ? askFor(r) : r.weightKey && cur.ask.get(r.weightKey); return <button key={r.id} className="lr" onClick={() => open(cur.p.id, "1", { point: r.id })}><span className="sti" aria-hidden="true">?</span><span className="lrt">{r.text} <span className={"chip " + (isConflict(r) ? "c-x" : r.status === "Unclear" ? "c-v" : "c-m")}>{isConflict(r) ? "Conflict" : STATUS_WORD[r.status]}</span>{q && <em>Ask: {q}</em>}</span></button>; })}
          {openR.length === 0 && <p className="none">Every key decision is answered.</p>}
          {openR.length > 0 && <button className="lmore" onClick={() => open(cur.p.id, "1")}>{openR.length === 1 ? "Review the open point" : `Review all ${openR.length} open points`}</button>}
        </section>
      </div>
    </div>);
  })();

  return (<div className="inbox">
    <Rail onTour={onTour} active={page} onHome={demo?.exit ?? guest?.home} onClients={() => { setSel(null); go("clients"); }} onMoney={() => { setSel(null); go("money"); }} onNew={demo ? () => { demo.exit(); setTimeout(toMessageBox, 80); } : () => setComposing(true)} theme={theme} toggleTheme={toggleTheme} onSignIn={guest?.signIn} account={demo ? <span /> : guest ? undefined : <Account email={email} verified={verified} note={composer.note} onSignOut={signOut} compact />} />
    <main className="desk">
      {demo && <aside className="dbar" aria-label="Demo"><span>{brief ? `Demo workspace, ${projects.length} made-up client${projects.length === 1 ? "" : "s"}` : "Demo workspace. Every client here is made up. Change anything: it stays in this browser and starts again each day."}</span>{brief && page === "clients" && <button onClick={() => setBrief(false)}>Show things to try</button>}<button onClick={again}>Start the demo again</button><button onClick={demo.exit}>Leave the demo</button></aside>}
      {guest && <aside className="dbar" aria-label="Without an account"><span>You are not signed in. These projects are saved in this browser.</span><button onClick={guest.demo}>Open the demo</button><button onClick={guest.signIn}>Sign in to back up</button></aside>}
      {demo && page === "clients" && !brief && <section className="dtry" aria-label="Things to try"><h2>Four things to try</h2><ul>{([
        ["priya", "2", "Ask what is missing", "Priya wrote in Hindi. Make a link and answer it as Priya."],
        ["meera", "3", "Get a yes", "Meera’s agreement is ready. Send it, then approve it as Meera."],
        ["ananya", "4", "Catch extra work", "Ananya wants subtitles too. Put a price on it and get a yes."],
        ["", "", "Follow the money", "What came in, what is late and what is still to come."],
      ]).map(x => (x[0] === "meera" && projects.some(p => p.id === DEMO_TAG + "meera" && p.signed) ? ["meera", "3", "See the approved version", "Meera said yes here. “Start the demo again” brings the question back."] : x)).filter(([who]) => !who || projects.some(p => p.id === DEMO_TAG + who)).map(([who, step, title, text]) => <li key={title}><button onClick={() => (who ? open(DEMO_TAG + who, step, step !== "4" && !projects.some(p => p.id === DEMO_TAG + who && p.signed) ? { part: "send" } : undefined) : go("money"))}><b>{title}</b><span>{text}</span></button></li>)}</ul></section>}
      {page === "money" ? <><header className="dkh"><div><h1>Finances</h1><p>What your clients agreed to, what came in, and what is still to come.</p></div></header>
        {loading ? <p role="status" className="muted">Loading your projects…</p> : <><Failed on={load === "error"} retry={retry} some={projects.length > 0} /><Finances items={money} open={open} /></>}</> : <>
      <header className="dkh"><div><h1>Clients</h1>{!loading && projects.length > 0 && <p>{counts.open ? `${counts.open} waiting for answers` : "Nothing is waiting for answers"}, {counts.ready} nearly ready, {counts.approved} approved</p>}</div>
        {!demo && <button className="ib dark" onClick={() => setComposing(true)}>+ New review</button>}</header>
      <div className="dkbar"><div className="itabs" role="tablist">{(["all", "open", "ready", "approved"] as Filter[]).map(k => <button key={k} role="tab" aria-selected={f === k} className={f === k ? "on" : ""} onClick={() => setF(k)}>{TAB[k]} {!loading && <span>{counts[k]}</span>}</button>)}</div><input className="isearch" type="search" placeholder={load === "ready" ? `Search ${projects.length} project${projects.length === 1 ? "" : "s"}` : "Search projects"} disabled={loading} value={q} onChange={e => setQ(e.target.value)} aria-label="Search projects" /></div>
      {temporary && projects.length > 0 && <p className="gnote">This is a trial server, and a restart can clear accounts. Your projects also stay in this browser. <button className="link" onClick={exportAll}>Download a backup</button></p>}
      {!guest && mail && !verified && load === "ready" && <p className="gnote">Confirm your email, so you can get back in if you forget your password. <button className="link" onClick={() => document.querySelector<HTMLButtonElement>("[data-acct]")?.click()}>Confirm email</button></p>}
      <Failed on={load === "error"} retry={retry} some={projects.length > 0} />
      {empty && demo ? <div className="ifirst"><h2>The demo is empty</h2><p>You deleted every demo client.</p><button className="btn primary" onClick={again}>Start the demo again</button></div> : empty ? <div className="ifirst"><span className="frb"><Spark /></span><h2>Your first client</h2><p>Paste what a client sent you, import a WhatsApp chat, or try the demo.</p><Composer {...composer} autoFocus /></div>
      : <ul className="clist" aria-busy={loading}>
        {loading ? <><li className="vh" role="status">Loading your projects</li>{[0, 1, 2, 3].map(i => <li key={i} className="isk" />)}</>
          : list.length === 0 ? <li className="inone">{projects.length ? <><p>{q.trim() ? `Nothing matches “${q.trim()}”${f === "all" ? "" : ` in ${TAB[f]}`}.` : `No ${TAB[f].toLowerCase()} projects.`}</p><button className="rbtn" onClick={() => { setQ(""); setF("all"); }}>Show all projects</button></> : <p>{load === "error" ? "No copies on this device." : "No projects yet."}</p>}</li>
          : list.map(v => <Row key={v.p.id} v={v} answered={answered.has(v.p.id)} open={() => open(v.p.id, stageOf(v.p) === "open" ? "1" : "3")} peek={() => setSel(v.p.id)} remove={() => remove(v.p)} save={() => exportOne(v.p)} rename={() => { const n = prompt("Project name", v.title)?.trim(); if (n && n !== v.title) rename(v.p, n.slice(0, 80)); }} />)}
      </ul>}
      {!demo && <p className="ifoot">{!guest && <><button className="link" onClick={() => setBackups(true)}>Backups</button> · </>}<button className="link" onClick={exportAll}>Download my projects</button> · <label className="link file">Restore from a file<input type="file" accept=".json,application/json" aria-label="Restore projects from a backup file" onChange={e => { importFile(e.target.files?.[0]); e.target.value = ""; }} /></label>{!guest && !loading && device.length > 0 && <> · <button className="link" onClick={() => setPick(new Set(device.filter(p => !isDemo(p.raw)).map(p => p.id)))}>Add projects from this device</button></>}</p>}</>}
    </main>
    {pane && <Dialog side label={`Quick look at ${cur!.title}`} onClose={() => setSel(null)}><button className="close" aria-label="Close" onClick={() => setSel(null)}>×</button>{pane}</Dialog>}
    {composing && <Dialog label="New review" onClose={() => setComposing(false)}><div className="cbh"><div><h2>New review</h2><p className="muted">Paste the client’s message, import a WhatsApp chat, or speak it.</p></div><button className="close" aria-label="Close" onClick={() => setComposing(false)}>×</button></div>
        <Composer {...composer} autoFocus /></Dialog>}
    {backups && <Dialog label="Backups" onClose={() => setBackups(false)}><div className="cbh"><div><h2>Backups</h2><p className="muted">Made by themselves while you work, about once an hour. Deleted projects stay here for 30 days.</p></div><button className="close" aria-label="Close" onClick={() => setBackups(false)}>×</button></div><Backups restore={restore} /></Dialog>}
    {pick && <Dialog label="Add projects from this device" onClose={() => setPick(null)}><div className="cbh"><div><h2>Add projects from this device</h2><p className="muted">Tick what belongs in your account. The rest stays on this device.</p></div><button className="close" aria-label="Close" onClick={() => setPick(null)}>×</button></div>
      <ul className="dlist">{device.map(p => <li key={p.id}><label><input type="checkbox" checked={pick.has(p.id)} onChange={() => setPick(s => { const n = new Set(s); n.has(p.id) ? n.delete(p.id) : n.add(p.id); return n; })} /><span><b>{p.name}</b>{isDemo(p.raw) && <em className="tagd">Demo</em>}<small>{ago(p.updated) === "now" ? "Edited just now" : `Edited ${ago(p.updated)} ago`}</small></span></label><button className="link" aria-label={`Delete ${p.name}`} onClick={() => { removeHere(p.id); setPick(s => { const n = new Set(s); n.delete(p.id); return n; }); }}>Delete</button></li>)}</ul>
      <div className="row"><button className="btn primary" disabled={!pick.size || adding} onClick={async () => { setAdding(true); await addDevice([...pick]); setAdding(false); setPick(null); }}>{adding ? "Adding…" : pick.size ? `Add ${pick.size} to my account` : "Tick a project to add"}</button><button className="btn ghost" onClick={() => setPick(null)}>Cancel</button></div></Dialog>}
  </div>);
}
