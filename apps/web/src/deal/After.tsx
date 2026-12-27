import { useState } from "react";
import type { Requirement } from "../types";
import { withCash, arrivals, withArrivals, handList, iso, longDate, METHOD, moneyOf, paySum, uid, type Book, type Version, type LifeStep, type Mark, type Method, type Pay, type PayState, type Wait } from "./book";
import { show } from "./money";
import { eventsOf, recordText } from "./record";
import { askFor, delayMessage, delayOf, lookOf, type WaitLook } from "./waits";
import { Amount } from "./TermsEdit";
import { dropBox } from "./typing";
import { thing } from "../details";
import { LinkBox } from "../approval/LinkPanel";
import { say, type Lang } from "../lang";
import { linkUrl, OFF } from "../approval/links";
import { payText } from "../approval/agreement";
import { saidBy, type HandItem } from "./handin";

type Copy = (t: string) => void;
const PAID: [PayState, string][] = [["unpaid", "Not paid"], ["partial", "Part paid"], ["paid", "Paid"], ["waived", "Not charged"], ["refunded", "Refunded"]];
export const HOW: [Method, string][] = [["message", "in a message"], ["phone", "on a call"], ["person", "in person"], ["told", "another way"]];

/** Money that came in several times. Each time has its own amount and day, and the total is their sum, so a correction never moves money to another month. */
function Arrivals({ pay, full, cur, today, set }: { pay: Pay; full?: number; cur: string; today: string; set: (x: Partial<Pay>) => void }) {
  const list = arrivals(pay), put = (i: number, x: { minor?: number; on?: string } | null) => set(withArrivals(x ? list.map((a, j) => (j === i ? { ...a, ...x } : a)) : list.filter((_, j) => j !== i), full));
  return (<ul className="arrive" aria-label={`Money that came in for ${pay.title}`}>{list.map((a, i) => <li key={`${i}/${list.length}`}><Amount id={`part${list.length}:${i}:${pay.id}`} label={`Amount ${i + 1}`} cur={cur} value={a.minor || undefined} set={v => put(i, { minor: Math.max(0, v ?? 0) })} />
    <input type="date" aria-label={`Day of amount ${i + 1}`} max={today} value={a.on ?? ""} onChange={e => put(i, { on: e.target.value > today ? today : e.target.value || undefined })} /><button className="link" aria-label={`Remove amount ${i + 1}`} onClick={() => put(i, null)}>Remove</button></li>)}
    <li className="arsum">Together <b>{show(list.reduce((n, a) => n + a.minor, 0), cur)}</b></li></ul>);
}
/** Money that came in although the agreement has no payment plan. It is only noted: the agreement stays as the client approved it. */
function Cash({ book, set, cur, today, planned }: { book: Book; set: (f: (b: Book) => Book) => void; cur: string; today: string; planned: boolean }) {
  const [minor, setMinor] = useState<number | undefined>(), [on, setOn] = useState(today), cash = book.cash;
  const add = () => { if (!minor || minor < 0) return; const list = [...(cash?.got ? arrivals(cash) : []), { minor, on }]; set(b => ({ ...b, cash: { id: cash?.id ?? uid(), title: "Money received", ...withArrivals(list), state: "partial" } as Pay })); setMinor(undefined); setOn(today); dropBox("cash:new"); };
  return (<div className="paylist cash">{!planned && <p className="hint">The agreement has no payment plan. Note here what came in. This does not change the agreement.</p>}
    {planned && !!cash?.got && <p className="hint">This money came in before there was a plan, and it is counted. If you mark one of the payments above as paid with it, take it out here, so it does not count twice.</p>}
    {!!cash?.got && <Arrivals pay={cash} cur={cur} today={today} set={x => set(b => ({ ...b, cash: x.got ? { ...cash, ...x, state: "partial" } : undefined }))} />}
    {!planned && <div className="moreline"><label>Amount that came in <Amount id="cash:new" label="Amount that came in" cur={cur} value={minor} set={setMinor} /></label><label>Came on <input type="date" max={today} value={on} onChange={e => setOn(!e.target.value || e.target.value > today ? today : e.target.value)} /></label><button className="rbtn" disabled={!minor || minor < 0} onClick={add}>Add it</button></div>}</div>);
}
/** What has come in and what is left. These are the freelancer's own notes, and it says so. */
export function Payments({ book, set, who, copy }: { book: Book; set: (f: (b: Book) => Book) => void; who: string; copy: Copy }) {
  const d = book.deal, s = paySum(withCash(d, book.cash)), rows = s.rows.filter(r => r.pay.id !== book.cash?.id), cur = moneyOf(d); if (!d.pays.length && !book.cash && !cur) return null;
  const pay = (id: string, x: Partial<Pay>) => set(b => ({ ...b, deal: { ...b.deal, pays: b.deal.pays.map(p => (p.id === id ? { ...p, ...x } : p)) } }));
  const today = iso(new Date()), [ahead, setAhead] = useState("");
  /** What came in before stays in its own month when the rest arrives later. */
  const move = (p: Pay, state: PayState, full?: number): Partial<Pay> => {
    if (state !== "paid" && state !== "partial") return { state, on: undefined, got: undefined, parts: undefined };
    const parts = p.parts ?? [], before = parts.reduce((n, x) => n + x.minor, 0);
    if (state === "paid" && p.state === "partial" && p.got && full !== undefined && p.got < full) return { state, got: full, on: today, parts: p.got > before ? [...parts, { minor: p.got - before, on: p.on }] : parts };
    if (state === "partial" && p.state === "paid" && parts.length) return { state, got: before, on: parts[parts.length - 1].on, parts: parts.length > 1 ? parts.slice(0, -1) : undefined };
    return { state, on: p.on ?? today, got: state === "partial" ? p.got : full };
  };
  /** One more part of the same payment. What came before keeps its own amount and day. */
  const more = (p: Pay, minor: number, on: string, full?: number) => {
    const parts = p.parts ?? [], before = parts.reduce((n, x) => n + x.minor, 0), got = (p.got ?? 0) + minor;
    pay(p.id, { got, on, state: full !== undefined && got >= full ? "paid" : "partial", parts: (p.got ?? 0) > before ? [...parts, { minor: p.got! - before, on: p.on }] : parts }); dropBox("paid:" + p.id);
  };
  const [extra, setExtra] = useState<{ id: string; minor?: number; on: string } | null>(null);
  const hi = who === "the client" ? "Hi!" : `Hi ${who}!`;
  return (<section className="fs"><h2>Payments</h2>
    <p className="paysum"><span>Received <b>{show(s.received, cur)}</b></span>{s.left !== undefined && <span>Still to come <b>{show(s.left, cur)}</b></span>}</p>
    {s.over > 0 && <p className="twarn" role="status">{show(s.over, cur)} more than the agreement asks for has come in. Settle with {who} what happens with it. BriefReady does not decide that.</p>}
    {s.ahead > 0 && <p className="twarn" role="status">{show(s.ahead, cur)} is noted on a day that has not come yet, so it is not counted as received. Check the date.</p>}
    {s.loose > 0 && <p className="twarn" role="status">{show(s.loose, cur)} came in without saying which of the open payments it was for. Mark that payment as paid first. Until then a reminder names only what is really left.{!!s.left && <> <button className="link" onClick={() => copy(`${hi} A small reminder: ${show(s.left!, cur)} of the agreed amount is still open. Could you let me know when it is done? Thank you!`)}>Copy a reminder for {show(s.left, cur)}</button></>}</p>}
    {rows.length > 0 && <ul className="paylist">{rows.map(r => <li key={r.pay.id}><div><b>{r.pay.title}</b><small>{[r.pay.when, r.pay.due && "due " + longDate(r.pay.due)].filter(Boolean).join(", ")}{r.late && <em className="tag op">late</em>}</small></div>
      <b className="amt">{r.minor === undefined ? "amount open" : show(r.minor, cur)}</b>
      <select value={r.pay.state} aria-label={r.pay.title + " status"} onChange={e => { const state = e.target.value as PayState; pay(r.pay.id, move(r.pay, state, r.minor)); dropBox("paid:" + r.pay.id); }}>{PAID.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      {(r.pay.state === "partial" || r.pay.state === "paid") && <div className="moreline">{!!r.pay.parts?.length && <Arrivals pay={r.pay} full={r.minor} cur={cur} today={today} set={x => pay(r.pay.id, x)} />}{r.pay.state === "partial" && !r.pay.parts?.length && <label>Amount received in all <Amount id={"paid:" + r.pay.id} label="Amount received" cur={cur} value={r.pay.got} set={v => pay(r.pay.id, { got: v })} /></label>}{r.pay.state === "partial" && r.pay.got === undefined && <small className="late">Write how much came. Until then it counts as nothing received.</small>}{!r.pay.parts?.length && <label>Date <input type="date" max={today} value={r.pay.on ?? ""} onChange={e => { const v = e.target.value; setAhead(v > today ? r.pay.id : ""); pay(r.pay.id, { on: v > today ? today : v || undefined }); }} /></label>}{ahead === r.pay.id && <small className="late">That day has not come yet, so today is noted.</small>}{r.pay.state === "partial" && !!r.pay.got && (extra?.id === r.pay.id
        ? <><label>New amount <Amount id={"more:" + r.pay.id} label="New amount" cur={cur} value={extra.minor} set={v => setExtra({ ...extra, minor: v })} /></label><label>Came on <input type="date" max={today} value={extra.on} onChange={e => setExtra({ ...extra, on: !e.target.value || e.target.value > today ? today : e.target.value })} /></label><button className="rbtn" disabled={!extra.minor || extra.minor < 0} onClick={() => { more(r.pay, extra.minor!, extra.on, r.minor); dropBox("more:" + r.pay.id); setExtra(null); }}>Add it</button></>
        : <button className="link" onClick={() => setExtra({ id: r.pay.id, on: today })}>More money came in</button>)}<label>Reference <input value={r.pay.ref ?? ""} placeholder="optional" onChange={e => pay(r.pay.id, { ref: e.target.value || undefined })} /></label></div>}
      {r.left > 0 && r.minor !== undefined && !s.loose && <button className="link" onClick={() => copy(`${hi} A small reminder about the “${r.pay.title}” payment of ${show(r.left, cur)}${r.pay.when ? ` (${r.pay.when.charAt(0).toLowerCase() + r.pay.when.slice(1)})` : ""}${r.pay.due ? `, planned for ${longDate(r.pay.due)}` : ""}. Could you let me know when it is done? Thank you!`)}>Copy a polite reminder</button>}
    </li>)}</ul>}
    {(!rows.length || book.cash) && <Cash book={book} set={set} cur={cur} today={today} planned={rows.length > 0} />}
    {!rows.length && !!s.left && <button className="link" onClick={() => copy(`${hi} A small reminder: ${show(s.left!, cur)} of the agreed amount is still open. Could you let me know when it is done? Thank you!`)}>Copy a polite reminder</button>}
    <p className="hint">You fill this in yourself. BriefReady does not check bank accounts and never contacts {who}.</p></section>);
}

const LOOK: Record<WaitLook, [string, string]> = { waiting: ["Waiting", "am"], late: ["Late", "op"], part: ["Partly here", "am"], here: ["Here", "add"], dropped: ["Not needed", ""] };
/** Things the work is waiting for, and what a delay does to the date. The agreed date only moves when the client agrees. */
export function Waits({ book, set, who, date, provides, copy, propose, locked }: { book: Book; set: (f: (b: Book) => Book) => void; who: string; date: string; provides: string[]; copy: Copy; propose: (date: string, why: string) => void; locked: boolean }) {
  const [working, setWorking] = useState(false), today = iso(new Date()), d = delayOf(book.waits, date, today, working), [own, setOwn] = useState("");
  const wait = (id: string, x: Partial<Wait>) => set(b => ({ ...b, waits: b.waits.map(w => (w.id === id ? { ...w, ...x } : w)) }));
  const add = (what: string) => set(b => ({ ...b, waits: [...b.waits, { id: uid(), what: what.charAt(0).toUpperCase() + what.slice(1), who, state: "pending", blocks: true }] }));
  // "send the logo and photos" is what the client promised. The thing to wait for is "The logo and photos".
  const named = (p: string) => { const t = thing(p); return t.charAt(0).toUpperCase() + t.slice(1); };
  const offer = provides.filter(p => !book.waits.some(w => [p.toLowerCase(), named(p).toLowerCase()].includes(w.what.toLowerCase()))), when = own || d.date || "";
  return (<section className="fs"><h2>Waiting for {who}</h2>
    {book.waits.length === 0 && <p className="hint">List what you need from {who} and by when. If it comes late, you get a ready message with a new date.</p>}
    <ul className="paylist">{book.waits.map(w => { const [l, c] = LOOK[lookOf(w, today)]; return <li key={w.id}><div><b>{w.what}</b><small><em className={"tag " + c}>{l}</em></small></div>
      <label>Needed by <input type="date" value={w.due ?? ""} onChange={e => wait(w.id, { due: e.target.value || undefined })} /></label>
      <select value={w.state} aria-label={w.what + " status"} onChange={e => { const state = e.target.value as Wait["state"]; wait(w.id, { state, got: state === "received" ? w.got ?? today : undefined }); }}><option value="pending">Not here yet</option><option value="partial">Part of it is here</option><option value="received">Received</option><option value="dropped">Not needed any more</option></select>
      <div className="moreline">{w.state === "received" && <label>Came on <input type="date" value={w.got ?? ""} max={today} onChange={e => wait(w.id, { got: e.target.value || undefined })} /></label>}
        <label className="tchk"><input type="checkbox" checked={w.blocks} onChange={e => wait(w.id, { blocks: e.target.checked })} />I cannot continue without it</label>
        {(w.state === "pending" || w.state === "partial") && <button className="link" onClick={() => copy(askFor(w, who))}>Copy a reminder</button>}
        <button className="link" onClick={() => set(b => ({ ...b, waits: b.waits.filter(x => x.id !== w.id) }))}>Remove</button></div></li>; })}</ul>
    <div className="tplans">{offer.slice(0, 5).map(p => <button key={p} className="rbtn" onClick={() => add(named(p))}>+ {named(p)}</button>)}
      <form onSubmit={e => { e.preventDefault(); const i = e.currentTarget.elements.namedItem("w") as HTMLInputElement; if (i.value.trim().length > 1) { add(i.value.trim()); i.value = ""; } }}><input name="w" placeholder="Something else, like API access" aria-label="Something else you are waiting for" /><button className="rbtn">Add</button></form></div>
    {d.days > 0 && <div className="delay" role="status"><p><b>{d.days} {working ? "working " : ""}day{d.days === 1 ? "" : "s"} lost so far.</b> {d.from.map(w => w.what).join(", ")} held the work up. Overlapping days are counted once.{d.open ? " It has not all arrived, so this can still grow." : ""}</p>
      <label className="tchk"><input type="checkbox" checked={working} onChange={e => { setWorking(e.target.checked); setOwn(""); }} />Count Monday to Friday only (holidays are not known)</label>
      <label>New delivery date <input type="date" value={when} onChange={e => setOwn(e.target.value)} /></label>
      <div className="tplans">{locked && <button className="btn primary sm" disabled={!when} onClick={() => propose(when, delayMessage(d, date, when, who))}>Ask {who} to agree to it</button>}<button className="rbtn" disabled={!when} onClick={() => copy(delayMessage(d, date, when, who))}>Copy the message</button></div>
      <p className="hint">The agreed date stays {date || "open"} until {who} says yes.</p></div>}
  </section>);
}

const MARKS: [Mark["state"] | "", string][] = [["", "Not started"], ["doing", "Working on it"], ["sent", "Delivered"], ["changes", "Changes asked"], ["accepted", "Accepted by client"]];
/** The checklist. Delivered is what the freelancer says; accepted is what the client said. */
export function Deliver({ items, book, set, done, setDone, who, copy, ask, cancel, project, lang, note }: { items: HandItem[]; book: Book; set: (f: (b: Book) => Book) => void; done: Set<string>; setDone: (id: string, on: boolean) => void; who: string; copy: Copy; /** Makes a link where the client checks these parts. Returns what went wrong. */ ask: (items: HandItem[], where: string) => Promise<string>; cancel: () => void; project: string; lang: Lang; note: (s: string) => void }) {
  const [where, setWhere] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState(""), last = book.handins[book.handins.length - 1], open = last?.state === "sent" ? last : undefined;
  const at = (id: string): Mark["state"] | "" => book.marks[id]?.state ?? (done.has(id) ? "sent" : ""), sent = items.filter(i => at(i.id) === "sent"), n = items.filter(i => at(i.id) === "accepted").length;
  const mark = (id: string, s: Mark["state"] | "") => { setDone(id, s === "sent" || s === "accepted"); set(b => { const { [id]: _, ...rest } = b.marks; return { ...b, marks: s ? { ...rest, [id]: { state: s, at: iso(new Date()) } } : rest }; }); };
  return (<section className="fs"><h2>Deliverables checklist</h2><p className="hint">Tick each item as you deliver it. {n > 0 ? `${who} accepted ${n} of ${items.length}.` : `Mark it accepted only when ${who} says so.`}</p>
    {items.length === 0 ? <p className="empty">Nothing is confirmed yet.</p> : <ul className="check dcheck">{items.map(c => <li key={c.id}><label><input type="checkbox" checked={["sent", "accepted"].includes(at(c.id))} onChange={e => mark(c.id, e.target.checked ? "sent" : "")} /><span>{c.text}</span></label>
      <select value={at(c.id)} aria-label={c.text + " status"} className={at(c.id)} onChange={e => mark(c.id, e.target.value as Mark["state"] | "")}>{MARKS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>{saidBy(book.marks[c.id], who) && <small className="hsaid">{saidBy(book.marks[c.id], who)}</small>}</li>)}</ul>}
    {last?.note && !open && <p className="hnote">{last.by} wrote: <q>{last.note}</q></p>}
    {open && <div className="hopen"><b>Waiting for {who} to check {open.items.length} part{open.items.length === 1 ? "" : "s"}</b><LinkBox token={open.token} cancel={cancel} note={note} text={say(lang, "Hi{0}, the work for {1} is ready. Please check it here: {2}", who === "the client" ? "" : " " + who, project, linkUrl(open.token))} /></div>}
    {sent.length > 0 && (!open || sent.map(i => i.id + i.text).join() !== open.items.map(i => i.id + i.text).join()) && <div className="hask"><label>Where can {who} see it? (optional) <input value={where} maxLength={300} onChange={e => setWhere(e.target.value)} placeholder="https://… or a short note. No passwords." /></label>
      <button className="rbtn p" disabled={busy} onClick={async () => { setBusy(true); const e = await ask(sent, where); setErr(e); setBusy(false); if (!e) setWhere(""); }}>{busy ? "Making the link…" : open ? `Make a new link with ${sent.length} part${sent.length === 1 ? "" : "s"}` : `Make a link where ${who} can accept it`}</button>
      {err && <p className="ferr" role="alert">{err === OFF ? "Links are not switched on for this copy of BriefReady. Use the message below instead." : err}</p>}</div>}
    {sent.length > 0 && <button className="link" onClick={() => copy(`${who === "the client" ? "Hi!" : `Hi ${who}!`} These parts are ready for you to check:\n${sent.map(i => "• " + i.text).join("\n")}\n\nPlease tell me if you accept them, or send me everything you want changed in one list.`)}>Copy a message that asks {who} to accept what you delivered</button>}
  </section>);
}

const STATE: Record<LifeStep["kind"], string> = { paused: "Paused", resumed: "Active again", cancelled: "Cancelled", closed: "Finished", reopened: "Active again", restarted: "Active again" };
export const lifeOf = (b: Book) => { const l = b.life[b.life.length - 1]; return l && ["paused", "cancelled", "closed"].includes(l.kind) ? { ...l, label: STATE[l.kind] } : undefined; };
/** Handover, and pausing or ending the project. Nothing is deleted when a project ends. */
export function Finish({ book, set, who, waiting, type }: { type: string; book: Book; set: (f: (b: Book) => Book) => void; who: string; waiting: string }) {
  const now = lifeOf(book), [why, setWhy] = useState("");
  const step = (kind: LifeStep["kind"]) => { set(b => ({ ...b, life: [...b.life, { id: uid(), ts: Date.now(), kind, why: why.trim() }], log: [...b.log, { ts: Date.now(), who: "you" as const, text: STATE[kind] + (why.trim() ? ": " + why.trim() : "") }] })); setWhy(""); };
  const got = (k: string) => book.marks["hand:" + k]?.state === "sent", HAND = handList(type, got), n = HAND.filter(got).length;
  return (<details className="tfold"><summary><b>Handover and closing</b><span>{now ? now.label : n ? `${n} of ${HAND.length} handed over` : "When the work is done"}</span></summary><div>
    <ul className="check">{HAND.map(k => <li key={k}><label><input type="checkbox" checked={got(k)} onChange={e => set(b => { const { ["hand:" + k]: _, ...rest } = b.marks; return { ...b, marks: e.target.checked ? { ...rest, ["hand:" + k]: { state: "sent", at: iso(new Date()) } } : rest }; })} /><span>{k}</span></label></li>)}</ul>
    <p className="hint">Send passwords in a safe way, not in BriefReady.</p>
    {waiting && !now && <p className="twarn">{waiting}</p>}
    <div className="tplans"><input value={why} onChange={e => setWhy(e.target.value)} placeholder={now ? "Why does it start again? (optional)" : "Reason (optional)"} aria-label="Reason" />
      {now ? <button className="rbtn" onClick={() => step(now.kind === "closed" ? "reopened" : "resumed")}>Start again</button> : <><button className="rbtn" onClick={() => step("closed")}>Project finished</button><button className="rbtn" onClick={() => step("paused")}>Pause</button><button className="rbtn" onClick={() => step("cancelled")}>Cancelled</button></>}</div>
    <p className="hint">The agreement, the versions and the payments stay as they are. What {who} owes after a cancelled project is between the two of you.</p>
  </div></details>);
}

/** Every approved version, newest first, with what the client saw. */
export function Versions({ book, print }: { book: Book; /** Opens the print window with this version. */ print: (v: Version) => void }) {
  const [on, setOn] = useState<string | null>(null), vs = [...book.versions].reverse(); if (!vs.length) return null;
  const lines = (rs: Requirement[]) => rs.filter(r => r.status === "Confirmed").map(r => r.text);
  return (<section className="vers"><h2 className="sec">Agreement versions</h2><ol>{vs.map(v => { const before = book.versions.find(x => x.n === v.n - 1), a = lines(v.reqs), b = before ? lines(before.reqs) : [], c = v.agreement?.change; return (
    <li key={v.id}><button aria-expanded={on === v.id} onClick={() => setOn(on === v.id ? null : v.id)}><b>V{v.n}</b><span>{v.what}<small>{v.at}. {METHOD[v.method]}{v.by ? `, by ${v.by}` : ""}</small></span>{v === vs[0] && <em className="tag add">In force</em>}</button>
      {on === v.id && <div className="vmore">{v.agreement ? <p>Price {v.agreement.total || v.agreement.price || "was open"}, delivery {v.agreement.date || "was open"}.</p> : <p>Price and date were not recorded with this approval.</p>}
        {!!v.agreement?.pays?.length && <p>Payments: {v.agreement.pays.map(payText).join("; ")}.</p>}
        {c && <p>{c.cost ? `${c.less ? "Reduced by" : "Extra cost"} ${c.cost}. ` : "No extra charge. "}{c.oldDate !== c.newDate ? `Date moved from ${c.oldDate || "open"} to ${c.newDate}.` : ""}</p>}{v.note && <p>Note: “{v.note}”</p>}
        <ul>{before ? <>{a.filter(x => !b.includes(x)).map(x => <li key={"+" + x} className="vadd">{x}</li>)}{b.filter(x => !a.includes(x)).map(x => <li key={"-" + x} className="vdel">{x}</li>)}{a.length === b.length && a.every(x => b.includes(x)) && <li>The scope itself did not change.</li>}</> : a.map(x => <li key={x}>{x}</li>)}</ul><button className="rbtn" onClick={() => print(v)}>Save version {v.n} as PDF</button></div>}</li>); })}</ol></section>);
}
export function LogList({ book, raw, name, who, save }: { book: Book; raw: string; name: string; who: string; save: (t: string) => void }) {
  const [only, setOnly] = useState<"all" | "you" | "app">("all"), all = eventsOf(book, raw), list = all.filter(e => only === "all" || (only === "you" ? e.source === "you" : e.source !== "you")).reverse();
  if (!book.log.length) return null;
  return <details className="tfold"><summary><b>Project record</b><span>{all.length} {all.length === 1 ? "entry" : "entries"}</span></summary><div>
    <div className="recbar"><label>Show <select value={only} onChange={e => setOnly(e.target.value as typeof only)}><option value="all">everything</option><option value="app">what BriefReady saved</option><option value="you">what you typed</option></select></label><button className="rbtn" onClick={() => save(recordText(name, who, book, raw))}>Download the record</button></div>
    <ul className="loglist">{list.map((l, i) => <li key={i}><time>{longDate(l.day)}</time><span>{l.text}<small>{l.source === "you" ? "You typed this date" : l.how ?? ""}</small></span></li>)}</ul>
    <p className="hint">This is your own record. It helps both of you remember, but it is not proof by itself.</p></div></details>;
}
