import { fit, saidRounds } from "./details";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTyping } from "./route";
import type { Requirement } from "./types";
import { fullText } from "./details";
import { askKey, isDay, namedMoney, PRICED, sortRequest, WORK, workReply, type Finding, type WorkKind } from "./deal/work";
import { creep, missing, offerStop, unmet, type Draft } from "./deal/orders";
import { dayOf, daysText, newDay, realDay, spanOf, timeText, twoTimes, MOST_DAYS } from "./deal/schedule";
import { baseOf, fits, isBlank, NONE, sameWords, sigOf, wordsOf, type Estimate } from "./deal/request";
import { dropBox, unread, useBoxes } from "./deal/typing";
import { active, longDate, moneyOf, totalOf, uid, iso, type Book, type Method, type Order, type OrderState } from "./deal/book";
import { CURRENCIES, show } from "./deal/money";
import VoiceTools from "./VoiceTools";
import { Amount } from "./deal/TermsEdit";
import { HOW } from "./deal/After";
import { LinkBox } from "./approval/LinkPanel";
import Compare, { Grown } from "./deal/Compare";

const split = (s?: string) => { const m = s?.match(/^([^:]{2,40}):\s*(.+)$/); return m ? { k: m[1].trim(), v: m[2].trim() } : { k: "", v: s?.trim() ?? "" }; };
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const STATE: Record<OrderState, [string, string]> = { draft: ["Not sent", ""], sent: ["Waiting for an answer", "am"], approved: ["Agreed", "add"], declined: ["Kept as it was", ""], asked: ["Wants something different", "am"], withdrawn: ["Cancelled by you", ""], old: ["Agreement changed since", "op"] };

/** Step 4: sort a new client message, reply, and offer a price and a date for what is extra. Nothing changes until the client agrees. */
export default function Extra({ note, id, reqs, type, who, signedAt, sample, share, onDraft, onAsked, book, setBook, date, offer, sendOrder, answerOrder, cancelOrder, linkText }: {
  note: (s: string) => void; onAsked: (cs: Finding[]) => void; id: string; reqs: Requirement[]; type: string; who: string; signedAt?: string; sample: string;
  share: (text: string) => JSX.Element;
  /** Nothing is approved yet: the request only becomes part of the draft. */
  onDraft: (msg: string, fs: Finding[]) => void;
  book: Book; setBook: (f: (b: Book) => Book) => void; date: string;
  offer: (fs: Finding[], msg: string, d: Draft) => Order;
  sendOrder: (o: Order) => Promise<string>; answerOrder: (o: Order, how: Method) => Promise<string>; cancelOrder: (o: Order) => void; linkText: (o: Order) => string;
}) {
  const [msg, setMsg] = useTyping("extra." + id), latest = useRef(msg); latest.current = msg;
  const [mine, setMine] = useState<{ text: string; auto: string; words: string[] } | null>(null), [est, setEst] = useState<Estimate>({ d: NONE, sig: "", words: [] }), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [told, setTold] = useState(""), [how, setHow] = useState<Method>("message");
  const said = saidRounds(reqs), rounds = book.deal.rounds ?? (said === undefined ? undefined : { n: said }), used = book.rounds.length;
  const fs = useMemo(() => sortRequest(reqs, msg, type, { n: rounds?.n, used }, book.sorted), [reqs, msg, type, rounds?.n, used, book.sorted]);
  useEffect(() => { onAsked(fs); }, [fs, onAsked]);
  const priced = fs.filter(f => PRICED.includes(f.kind)), real = priced.some(f => f.kind !== "settled"), locked = !!signedAt, now = active(book), base = moneyOf(now?.deal);
  // An estimate counts only for the request and the version it was made for. When either changes it waits until the freelancer says it still fits.
  const sig = sigOf(priced, now?.id, date), words = useMemo(() => wordsOf(msg), [msg]), good = fits(est, sig, words), d = good ? est.d : NONE, stale = !good && !isBlank(est.d);
  const setD = (x: Draft) => setEst({ d: x, sig, words }), cur = base || d.cur || "";
  const signedText = (t?: string) => { const r = reqs.find(x => x.text === t); return r ? fullText(r) : t; };
  const wrong = unread("extra", useBoxes()), ask = !base && !d.free && !!d.cost && !d.cur ? "Choose the currency of the extra cost." : "", next = newDay(d, date);
  // How far the date moves, always counted from the two dates themselves.
  const span = spanOf({ days: d.days, working: d.working, oldDate: date, newDate: next ? longDate(next) : date });
  // The client named another delivery date: the freelancer picks one, so no date is taken over or dropped in silence.
  const dayAsk = priced.find(isDay)?.label.replace(/^Delivery date:\s*/i, ""), dayIso = dayAsk ? dayOf(dayAsk) : undefined, oldIso = dayOf(date), noDay = missing(d, date, dayAsk);
  // The same offer the client would get, so this table and their page can never differ.
  const made = locked && real ? offer(priced, msg, wrong || ask || noDay ? NONE : d) : undefined;
  const broken = !(wrong || ask || noDay) ? unmet(priced, { cost: d.cost ?? 0, later: span.way === "later", total: made?.next ? totalOf(made.next.deal).minor : undefined, date: made?.next?.agreement.date, cur: made?.next ? moneyOf(made.next.deal) : undefined }) : [], brokenKey = broken.length ? [sig, d.cost, next, ...broken].join("|") : "";
  const need = wrong || noDay || ask || (made ? offerStop(book, made) : "") || (broken.length && told !== brokenKey ? `This does not fit what ${who} said. Change it, or tick the box above.` : "");
  const known = !need ? { cost: d.free || !d.cost ? "none" : d.cost < 0 ? show(-d.cost, cur) + " less" : show(d.cost, cur), days: timeText(span, next ? longDate(next) : date), stays: dayAsk && (next ?? oldIso) !== dayIso ? next ? longDate(next) : date : undefined } : undefined;
  // The freelancer's own wording stays while the request and the price stay. It may name an old price otherwise, also one typed by hand.
  const auto = fs.length ? workReply(fs, known) : "", edit = mine && mine.auto === auto && sameWords(mine.words, words) ? mine.text : null, reply = edit ?? auto, setEdit = (t: string | null) => setMine(t === null ? null : { text: t, auto, words });
  const plan = made?.next?.agreement, over = plan?.open.find(o => o.text === "Money already paid");
  const box = useRef<HTMLTextAreaElement>(null);
  useEffect(() => fit(box.current), [reply]); // the reply grows when a price is added
  const Who = cap(who), clear = () => { setMsg(""); setMine(null); setEst({ d: NONE, sig: "", words: [] }); dropBox("extra:cost"); setErr(""); };
  const count = (k: WorkKind) => fs.filter(f => f.kind === k).length, named = namedMoney(msg);
  const make = async (f: (o: Order) => Promise<string> | string) => { if (need || busy) return; setBusy(true); const e = await f(offer(priced, msg, d)); setBusy(false); setErr(e); if (!e) clear(); };
  /** Puts a saved offer back on the table. Its price and time wait for a check, and days that did not fit its date are left out. */
  const again = (o: Order) => {
    const odd = twoTimes(o, o.next?.agreement.change?.oldDate ?? ""), when1 = odd ? {} : o.days !== undefined ? { days: o.days, working: !!o.working } : { date: o.date };
    setMsg(o.msg); setMine(null); dropBox("extra:cost"); setErr("");
    setEst({ d: { ...NONE, cost: o.free ? undefined : o.cost, free: !!o.free, hours: o.hours, ...when1 }, sig: sigOf([], o.base ?? ""), words: [] });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const save = (o: Order) => { setBook(b => ({ ...b, orders: [...b.orders, o] })); return ""; };
  return (<div className="xtra">
    <section className="xpaste">
      <div className="rth"><b>New message from {who}</b>{signedAt ? <span>Compared with version {active(book)?.n ?? 1}, approved {signedAt}</span> : <span className="warn">{book.versions.length ? "You are editing the agreement: comparing with your draft" : "Nothing is approved yet: comparing with the current brief"}</span>}</div>
      <textarea value={msg} onChange={e => setMsg(e.target.value)} placeholder={`Paste what ${who} sent after the scope was agreed…`} aria-label="New client message" rows={3} />
      <div className="xpa"><button className="rbtn" onClick={() => setMsg(sample)}>Try a sample</button><VoiceTools id="xv0" note={note} onText={t => setMsg((latest.current ? latest.current + "\n" : "") + t)} />{msg && <button className="rbtn" onClick={clear}>Clear</button>}</div>
    </section>
    {msg.trim() && fs.length === 0 && <p className="xnone">No change found against the agreed scope. Read the message yourself too: this only knows the items BriefReady can extract.</p>}
    {fs.length > 0 && <div className="xgrid">
      <section className="xtable" aria-label="Changes">
        <p className="xsum">{(Object.keys(WORK) as WorkKind[]).filter(count).map(k => `${count(k)} ${WORK[k].label.toLowerCase()}`).join(", ")}</p>
        <div className="xr xh"><span>Change</span><span>Agreed {signedAt ? "on " + signedAt.split(",")[0] : ""}</span><span>Now asked</span></div>
        {fs.map(f => { const now = split(f.label.replace(/^Extra request:\s*/i, "")), old = split(signedText(f.signed)), w = WORK[f.kind], fresh = !f.signed; return (
          <details key={f.id + f.quote} className="xd"><summary className="xr">
            <span><em className={"chip " + w.tone}>{w.label}</em>{(now.k || old.k) && <small>{now.k || old.k}</small>}</span>
            <span className="xo">{fresh ? <small>Not in the agreement</small> : f.kind === "changed" && now.v !== old.v && !now.v.startsWith("Redo") ? <s>{old.v}</s> : old.v || now.v}</span>
            <span className="xn">{f.kind === "removed" ? <s>{now.v}</s> : <b>{cap(now.v)}</b>}</span></summary>
            <div className="xwhy"><p>{f.why}</p><p className="hint">{who} wrote “{f.quote.trim()}”.{f.review ? " Decide about the price or the date before you say yes." : ""}</p>
              <label>Not right? This is <select value={f.kind} onChange={e => { const k = e.target.value; setBook(b => ({ ...b, sorted: { ...b.sorted, [askKey(f.quote)]: k } })); }}>{(Object.keys(WORK) as WorkKind[]).map(k => <option key={k} value={k}>{WORK[k].label}</option>)}</select></label></div>
          </details>); })}
        {(count("revision") > 0 || count("over") > 0) && <div className="xrounds"><span>{rounds ? `${used} of ${rounds.n} rounds of changes used` : "No number of rounds is agreed"}</span><button className="rbtn" onClick={() => { setBook(b => ({ ...b, rounds: [...b.rounds, { id: uid(), at: iso(new Date()), what: msg.trim().slice(0, 200) }] })); }}>Count this message as one round</button></div>}
      </section>
      {real && (locked ? <section className="xoffer" aria-label="Price of this change">
        <h2 className="rph">What does it cost?</h2>
        {named.length > 0 && <p className="hint">{Who} mentioned {named.join(" and ")}. You decide the price.</p>}
        {stale && <p className="twarn" role="status">{baseOf(est.sig) !== (now?.id ?? "") ? "The agreement has changed since you prepared this estimate." : est.words.length ? "The request has changed since you prepared this estimate." : "This estimate was saved earlier."} Please check the price and the delivery time. You had: {[est.d.cost !== undefined && show(est.d.cost, base || est.d.cur || ""), est.d.free && "“no extra charge”", est.d.days !== undefined && `${est.d.days} extra ${est.d.working ? "working " : ""}day${est.d.days === 1 ? "" : "s"}`, est.d.date && `date ${longDate(est.d.date)}`, est.d.hours !== undefined && `${est.d.hours} hours`].filter(Boolean).join(", ") || "Monday to Friday only"}. <button className="link" onClick={() => setD(est.d)}>Keep the previous estimate</button></p>}
        {priced.filter(f => f.cond).map(f => <p key={f.id} className="hint">{Who} wants this only on a condition: “{f.cond}”.</p>)}
        {dayAsk && <p className="twarn" role="status">{Who} asks for {dayAsk}{date ? `. You agreed on ${date}` : ""}. Which date will you promise?</p>}
        {dayAsk && <p className="xpa">{dayIso && <button className="rbtn" onClick={() => setD({ ...d, date: dayIso, days: undefined, working: false })}>Use {longDate(dayIso)}</button>} {oldIso && oldIso !== dayIso && <button className="rbtn" onClick={() => setD({ ...d, date: oldIso, days: undefined, working: false })}>Keep {longDate(oldIso)}</button>}</p>}
        <div className="xof">
          <div><label>Extra cost<Amount id="extra:cost" label="Extra cost" cur={cur} minus value={d.cost} set={(v, bad) => setD({ ...d, cost: v, free: v === undefined && !bad ? d.free : false })} placeholder={d.free ? "none" : "8000"} /></label>
          {!base && !d.free && <select value={d.cur ?? ""} aria-label="Currency of the extra cost" onChange={e => setD({ ...d, cur: e.target.value || undefined })}><option value="">Currency</option>{CURRENCIES.map(c => <option key={c}>{c}</option>)}</select>}
          <label className="tchk"><input type="checkbox" checked={d.free} onChange={e => { dropBox("extra:cost"); setD({ ...d, free: e.target.checked, cost: undefined }); }} />No extra charge</label>
          {(d.cost ?? 0) < 0 && (now?.deal?.pays.length ?? 0) > 1 && <label className="tchk">Take it off <select value={d.spread ?? "last"} aria-label="Which payments get smaller" onChange={e => setD({ ...d, spread: e.target.value as Draft["spread"] })}><option value="last">the last payment first</option><option value="share">every open payment</option></select></label>}</div>
          <div><label>Extra days<input type="number" min={0} max={MOST_DAYS} value={d.days ?? ""} placeholder={d.date ? "" : "5"} onChange={e => setD({ ...d, days: e.target.value === "" ? undefined : +e.target.value, date: undefined })} /></label>
          <label className="tchk"><input type="checkbox" checked={d.working} disabled={!!d.date} onChange={e => setD({ ...d, working: e.target.checked })} />Monday to Friday only</label></div>
          <div><label>Or a new date<input type="date" value={d.date ?? ""} onChange={e => setD({ ...d, date: e.target.value || undefined, ...(e.target.value ? { days: undefined, working: false } : {}) })} /></label>{realDay(d.date) && <small>{span.way === "later" ? `${daysText(span)} later than agreed` : span.way === "earlier" ? `${daysText(span)} earlier than agreed` : span.way === "same" ? "The same as agreed" : "Used instead of extra days"}</small>}</div>
          <div><label>Your hours<input type="number" min={0} step={0.5} value={d.hours ?? ""} placeholder="optional" onChange={e => setD({ ...d, hours: e.target.value === "" ? undefined : Math.max(0, +e.target.value) })} /></label><small>Only you see this</small></div>
        </div>
        {broken.length > 0 && <div className="twarn" role="status">{Who} said “{broken.join("”, “")}”. This price or date does not fit that.<label className="tchk"><input type="checkbox" checked={told === brokenKey} onChange={e => setTold(e.target.checked ? brokenKey : "")} />I know, ask {who} anyway</label></div>}
        {plan && <Compare was={active(book)?.agreement} next={plan} need={broken.length ? "" : need} />}
        {over && !need && <p className="twarn" role="status">{over.note} The client sees this line too. BriefReady does not promise a refund.</p>}
        {!need && <p className={active(book)?.agreement ? "vh" : "xnew"} role="status">{plan?.change?.newTotal && `New total ${plan.change.newTotal}. `}Delivery {next ? longDate(next) : date || "still open"}.</p>}
        <div className="apb"><button className="btn primary" disabled={!!need || busy} onClick={() => void make(async o => sendOrder(o))}>{busy ? "Making the link…" : `Make a link for ${who}`}</button><button className="rbtn" disabled={!!need || busy} onClick={() => void make(save)}>Save for later</button></div>
        <p className="hint">{need || `${Who} sees the price and the date, and can say yes, ask for something else, or keep the original plan.`}</p>
        {!need && <div className="xsaid"><span>{Who} already agreed</span><select value={how} aria-label="How they agreed" onChange={e => setHow(e.target.value as Method)}>{HOW.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select><button className="rbtn" disabled={busy} onClick={() => void make(o => answerOrder(o, how))}>Record the yes</button></div>}
        {err && <p className="ferr" role="alert">{err}</p>}
      </section> : <section className="xoffer"><button className="ayes wide" onClick={() => { onDraft(msg, priced); clear(); }}>Add this to the draft agreement</button><p className="hint">Nothing is approved yet, so this only updates your draft. {Who} approves everything together in step 3.</p></section>)}
      <section className="apreview">
        <div className="rth"><b>Your reply</b>{edit !== null ? <button className="link" onClick={() => setEdit(null)}>Reset</button> : <span>click to edit</span>}</div>
        <textarea className="abub" ref={box} value={reply} onChange={e => setEdit(e.target.value)} aria-label="Reply to the client" />
        {share(reply)}
      </section>
    </div>}
    <Orders book={book} setBook={setBook} who={who} locked={locked} sendOrder={sendOrder} answerOrder={answerOrder} cancelOrder={cancelOrder} linkText={linkText} again={again} />
  </div>);
}

/** Every change offered so far, and what the small ones add up to. */
function Orders({ book, setBook, who, locked, sendOrder, answerOrder, cancelOrder, linkText, again }: { again: (o: Order) => void; book: Book; setBook: (f: (b: Book) => Book) => void; who: string; locked: boolean; sendOrder: (o: Order) => Promise<string>; answerOrder: (o: Order, how: Method) => Promise<string>; cancelOrder: (o: Order) => void; linkText: (o: Order) => string }) {
  const [err, setErr] = useState(""), [how, setHow] = useState<Method>("message"), cur = moneyOf(active(book)?.deal), c = creep(book), now = active(book)?.id;
  if (!book.orders.length) return null;
  const h = (n: number) => `${n} hour${n === 1 ? "" : "s"}`;
  return (<section className="xorders" aria-label="Changes so far"><h2 className="rph">Changes so far</h2>
    <ul>{[...book.orders].reverse().map(o => { const stale = ["draft", "sent", "asked"].includes(o.state) && o.base !== now, [l, tone] = STATE[stale ? "old" : o.state], ch = o.next?.agreement.change, oc = moneyOf(o.next?.deal) || cur, odd = !stale && ["draft", "asked"].includes(o.state) && twoTimes(o, ch?.oldDate ?? ""); return (<li key={o.id}>
      <div className="xoh"><b>{o.title}</b><em className={"tag " + tone}>{l}</em></div>
      <p>{o.cost === undefined ? "Price open" : o.cost === 0 ? "No extra charge" : o.cost < 0 ? show(-o.cost, oc) + " less" : show(o.cost, oc)}{ch && ch.oldDate !== ch.newDate ? `, delivery ${ch.newDate}` : ""}{o.hours ? `, ${h(o.hours)}` : ""}{o.at ? `. ${o.by ?? cap(who)}, ${o.at}` : ""}</p>
      {o.note && <p><q>{o.note}</q></p>}
      {ch && o.base === now && <details className="xcmp"><summary>Compare with the agreement</summary><Compare was={active(book)?.agreement} next={o.next!.agreement} /></details>}
      {o.state === "sent" && !stale && <LinkBox token={o.token!} text={linkText(o)} cancel={() => cancelOrder(o)} />}
      {stale && <p className="hint">The agreement changed after this was made, so a yes to it would not count. {o.msg ? <button className="link" onClick={() => again(o)}>Check the price and the time again</button> : "Make a new offer."}</p>}
      {odd && <p className="hint">The extra days and the new date in this offer do not fit together. {o.msg ? <button className="link" onClick={() => again(o)}>Check the time again</button> : "Make a new offer."}</p>}
      {(o.state === "draft" || o.state === "sent" || o.state === "asked") && !stale && !odd && locked && <div className="apb">{o.state !== "sent" && <button className="rbtn p" onClick={async () => setErr(await sendOrder(o))}>Make a link</button>}
        <span className="xsaid"><select value={how} aria-label="How they agreed" onChange={e => setHow(e.target.value as Method)}>{HOW.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select><button className="rbtn" onClick={async () => setErr(await answerOrder(o, how))}>{cap(who)} said yes</button></span></div>}
      {o.state === "approved" && !!o.cost && <label className="tchk"><input type="checkbox" checked={!!o.billed} onChange={e => setBook(b => ({ ...b, orders: b.orders.map(x => (x.id === o.id ? { ...x, billed: e.target.checked } : x)) }))} />Billed</label>}
    </li>); })}</ul>
    {err && <p className="ferr" role="alert">{err}</p>}
    <Grown book={book} />
    <div className="creep"><p><b>Added up:</b> {c.approved.length} agreed{c.billed ? ` for ${show(c.billed, cur)}` : ""}{c.credit ? `${c.billed ? " and" : ""} ${show(c.credit, cur)} taken off` : ""}, {c.free.length} of them without charge, {c.declined.length} not wanted, {c.offered.length} still open.{c.hours ? ` Extra effort: ${h(c.hours)}${c.hoursFree ? `, ${h(c.hoursFree)} of it unpaid` : ""}.` : ""}{c.worth ? ` At your rate that is about ${show(c.worth, cur)}. This is an estimate, not money owed.` : ""}</p>
      {c.hours > 0 && <label>Your hourly rate, for this estimate only <Amount id="rate:hour" label="Your hourly rate" cur={cur} placeholder="800" value={book.rate} set={v => setBook(b => ({ ...b, rate: v }))} /></label>}</div>
    {book.orders.some(o => o.state === "approved" && o.next) && <p className="hint">Each agreed change made a new version. See them under “What changed”.</p>}
  </section>);
}
