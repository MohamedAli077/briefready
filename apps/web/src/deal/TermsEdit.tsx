import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { assumptionsFrom, type Edits } from "../assume";
import type { Requirement } from "../types";
import { moneyOf, NO_DEAL, paySum, priced, priceText, uid, type Cost, type Deal, type Pay, type Price, type PriceKind } from "./book";
import { CURRENCIES, show, showSaid } from "./money";
import { dropBox, readBox, setBox, useBoxes } from "./typing";
import { EXPENSES, readMoney, type Line, type Money } from "./talk";

const KINDS: [PriceKind, string][] = [["fixed", "One price"], ["estimate", "Estimate"], ["range", "From – to"], ["month", "Per month"], ["hour", "Per hour"], ["day", "Per day"], ["unit", "Per piece"], ["free", "No charge"]];
const COUNT: Partial<Record<PriceKind, string>> = { month: "months", hour: "hours", day: "days", unit: "pieces" };
const plain = (minor?: number) => (minor === undefined ? "" : show(minor, "").trim());

/**
 * An amount as people type it: 20000, 20,000, 20k, 1.5 lakh. "id" is the part of the page and the box, like "terms:price".
 * While the text cannot be read there is no amount: an older one is never kept behind it, and unread() stops the buttons.
 */
export function Amount({ id, value, set, label, cur, placeholder = "0", minus = false, zero }: { id: string; value?: number; set: (minor?: number, bad?: boolean) => void; label: string; cur?: string; placeholder?: string; minus?: boolean; zero?: string }) {
  const box = useBoxes()[id], text = box?.text ?? null, bad = box?.bad ?? "", mine = useRef(value);
  // The amount was changed from somewhere else, for example with "Use it": what was typed here before no longer counts.
  useEffect(() => { if (value !== mine.current) { mine.current = value; dropBox(id); } }, [value, id]);
  return (<span className={"amb" + (bad ? " bad" : "")}>{cur && <i>{cur === "INR" ? "₹" : show(0, cur).replace(/[\d.,\s]/g, "")}</i>}
    <input id={"am-" + id} inputMode={minus ? "text" : "decimal"} value={text ?? plain(value)} placeholder={placeholder} aria-label={label} aria-invalid={!!bad} aria-describedby={bad ? "amb-" + id : undefined}
      onChange={e => { const s = e.target.value, r = readBox(s, { cur, minus, zero }); setBox(id, { text: s, label, bad: r.bad }); mine.current = r.minor; set(r.minor, !!r.bad); }} onBlur={() => { if (!bad) dropBox(id); }} />
    {bad && <small className="ambe" id={"amb-" + id} role="alert">{bad}</small>}</span>);
}
/** Opens by itself when something needs a look. It never closes by itself, so a row does not disappear while it is being typed. */
function Fold({ title, now, children, open }: { title: string; now: string; children: ReactNode; open?: boolean }) {
  const box = useRef<HTMLDetailsElement>(null); useEffect(() => { if (open && box.current) box.current.open = true; }, [open]);
  return <details className="tfold" ref={box}><summary><b>{title}</b><span>{now}</span></summary><div>{children}</div></details>;
}
/** A price said in the chat, as a price here. Only used when the freelancer clicks it. */
const fromSaid = (m: Money, money: { cur: string; guess?: boolean }): Price => ({ kind: m.min !== undefined ? "range" : m.every === "month" || m.every === "hour" || m.every === "day" ? m.every : m.unit ? "unit" : m.approx ? "estimate" : "fixed", minor: m.min ?? m.minor, max: m.min !== undefined ? m.minor : undefined, ...(m.cur ? { cur: m.cur } : money), count: m.count, unit: m.unit });
const PLANS: [string, (id: () => string) => Pay[]][] = [
  ["Half now, half on delivery", id => [{ id: id(), title: "Advance", pct: 50, when: "Before work starts", state: "unpaid" }, { id: id(), title: "Final payment", pct: 50, when: "On delivery", state: "unpaid" }]],
  ["Three parts", id => [{ id: id(), title: "Advance", pct: 30, when: "Before work starts", state: "unpaid" }, { id: id(), title: "Second payment", pct: 40, when: "After you approve the design", state: "unpaid" }, { id: id(), title: "Final payment", pct: 30, when: "On delivery", state: "unpaid" }]],
  ["All on delivery", id => [{ id: id(), title: "Full payment", pct: 100, when: "On delivery", state: "unpaid" }]],
];

/** The freelancer's price, payments and terms. Nothing is filled in by itself: the chat only gives suggestions to click. */
export default function TermsEdit({ deal, set, lines, reqs, edits, setEdits, who }: { deal: Deal; set: (d: Deal) => void; lines: Line[]; reqs: Requirement[]; edits: Edits; setEdits: (e: Edits) => void; who: string }) {
  const said = useMemo(() => readMoney(lines), [lines]), p = deal.price;
  // One currency in the whole chat also counts for an amount without one. No currency at all is a question for the freelancer.
  const curs = [...new Set(said.all.map(m => m.cur).filter(Boolean))], vague = said.all.length > 0 && !curs.length;
  const sayCur: { cur: string; guess?: boolean } = curs.length === 1 ? { cur: curs[0] } : { cur: "INR", ...(said.all.length ? { guess: true } : {}) }, money = moneyOf(deal) || said.budget?.cur || sayCur.cur;
  const price = (x: Partial<Price>) => set({ ...deal, price: { kind: "fixed", minor: 0, cur: money, ...(vague && !p ? { guess: true } : {}), ...p, ...x } });
  const hasMoney = priced(p) || deal.added.length > 0 || deal.pays.some(x => x.minor) || !!deal.rounds?.extra;
  /** Changing the currency converts nothing, so it is never done without saying so. */
  const setCur = (c: string) => { if (c === p?.cur && !p.guess) return; if (hasMoney && !p?.guess && !confirm(`Nothing is converted. The numbers stay the same, so ${show(p?.minor || 100000, money)} becomes ${show(p?.minor || 100000, c)}. Change the currency?`)) return; price({ cur: c, guess: undefined }); };
  const sum = paySum(deal), assumed = useMemo(() => assumptionsFrom(reqs, edits), [reqs, edits]);
  const pay = (id: string, x: Partial<Pay>) => set({ ...deal, pays: deal.pays.map(y => (y.id === id ? { ...y, ...x } : y)) });
  const cost = (id: string, x: Partial<Cost>) => set({ ...deal, costs: deal.costs.map(y => (y.id === id ? { ...y, ...x } : y)) });
  const picks: { label: string; text: string; use: () => void }[] = [];
  const same = (a: Price) => !!p && p.minor === a.minor && p.kind === a.kind && p.cur === a.cur, of = (m: Money) => fromSaid(m, sayCur);
  if (said.agreed && !same(of(said.agreed.money))) picks.push({ label: `${showSaid(said.agreed.money)}: they said “${said.agreed.yes.trim().slice(0, 40)}”`, text: "Use the price from the chat", use: () => set({ ...deal, price: of(said.agreed!.money) }) });
  else if (said.quote && !same(of(said.quote))) picks.push({ label: `${showSaid(said.quote)} was quoted in the chat`, text: "Use it", use: () => set({ ...deal, price: of(said.quote!) }) });
  if (said.counter && said.counter.minor !== said.quote?.minor && !same(of(said.counter))) picks.push({ label: `${who} asked for ${showSaid(said.counter)}`, text: "Use it", use: () => set({ ...deal, price: of(said.counter!) }) });
  if (!priced(p) && said.budget) picks.push({ label: `${who}’s budget is ${said.budget.cap ? "up to " : ""}${said.budget.min !== undefined ? show(said.budget.min, said.budget.cur) + " to " : ""}${show(said.budget.max, said.budget.cur)}${said.budget.every ? " per " + said.budget.every : ""}${said.budget.cur ? "" : " (no currency given)"}`, text: "Use it as my price", use: () => set({ ...deal, price: { kind: said.budget!.every === "month" || said.budget!.every === "hour" || said.budget!.every === "day" ? said.budget!.every : "fixed", minor: said.budget!.max, ...(said.budget!.cur ? { cur: said.budget!.cur } : sayCur) } }) });
  const boxes = useBoxes(), costs = said.expenses.filter(m => m.what && !deal.costs.some(c => c.what === m.what));
  /** What the client says they have already sent. It is their word, so it is shown and never counted by itself. */
  const told = said.paid.filter(m => m.who === "client" && !deal.pays.some(x => (x.state === "paid" || x.state === "partial") && (x.got ?? x.minor) === m.minor)).slice(0, 3);
  const payNow = !deal.pays.length ? "Not planned yet" : sum.diff === undefined || sum.diff === 0 ? `${deal.pays.length} payment${deal.pays.length === 1 ? "" : "s"}` : "Does not match the price";
  return (<section className="terms" aria-label="Your price and terms">
    <h2 className="rph">Your price</h2>
    {picks.length > 0 && <ul className="tpick">{picks.map(x => <li key={x.label}><span>{x.label}</span><button className="rbtn" onClick={x.use}>{x.text}</button></li>)}</ul>}
    <div className="tprice">
      <select value={p?.kind ?? "fixed"} aria-label="Kind of price" onChange={e => { const kind = e.target.value as PriceKind; if (kind === "free") dropBox("terms:price"); if (kind !== "range") dropBox("terms:max"); price({ kind, count: undefined, max: undefined }); }}>{KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      {p?.kind !== "free" && <><select value={money} aria-label="Currency" onChange={e => setCur(e.target.value)}>{CURRENCIES.map(c => <option key={c}>{c}</option>)}</select>
        <Amount id="terms:price" label="Your price" cur={money} zero="To work for nothing, choose “No charge”." value={p && p.minor > 0 ? p.minor : undefined} set={v => price({ minor: v ?? 0 })} />
        {p?.kind === "range" && <><span>to</span><Amount id="terms:max" label="Highest price" cur={money} value={p.max} set={v => price({ max: v })} /></>}
        {p && COUNT[p.kind] && <label className="tcount">for <input type="number" min={0} max={1000000} value={p.count ?? ""} placeholder="?" aria-label={"Number of " + COUNT[p.kind]} onChange={e => price({ count: Math.min(1e6, Math.max(0, +e.target.value)) || undefined })} />{p.kind === "unit" ? <input value={p.unit ?? ""} placeholder="reels" aria-label="What each piece is" onChange={e => price({ unit: e.target.value.replace(/s$/, "") || undefined })} /> : COUNT[p.kind]}</label>}</>}
      {(p || boxes["terms:price"]) && <button className="link" onClick={() => { dropBox("terms:price"); dropBox("terms:max"); set({ ...deal, price: undefined }); }}>Clear</button>}
    </div>
    {p?.guess && priced(p) && p.kind !== "free" && <p className="twarn" role="status">The chat never says which currency. <button className="link" onClick={() => price({ guess: undefined })}>Yes, my price is in {p.cur}</button> or choose another one above.</p>}
    {p && priced(p) && p.kind !== "fixed" && p.kind !== "free" && <p className="hint">The agreement says: {priceText(p)}</p>}
    {told.map((m, i) => <p className="twarn" role="status" key={i}>{who.charAt(0).toUpperCase() + who.slice(1)} wrote that {showSaid(m)} was already paid. Check your account. It counts as received only when you note it after the approval. {!deal.pays.some(x => x.minor === m.minor) && <button className="link" onClick={() => set({ ...deal, pays: [...deal.pays, { id: uid(), title: "Advance", minor: m.minor, state: "unpaid" }] })}>Add it as a payment</button>}</p>)}
    <Fold title="Payments" now={payNow} open={sum.diff !== undefined && sum.diff !== 0}>
      {deal.pays.length === 0 && <div className="tplans">{PLANS.map(([l, f]) => <button key={l} className="rbtn" onClick={() => set({ ...deal, pays: f(uid) })}>{l}</button>)}</div>}
      {deal.pays.map((x, i) => <div className="trow" key={x.id}>
        <input value={x.title} aria-label="Payment name" onChange={e => pay(x.id, { title: e.target.value })} />
        <span className="tamt">{x.pct !== undefined ? <><input type="number" min={0} max={100} value={x.pct} aria-label={x.title + " percent"} onChange={e => pay(x.id, { pct: Math.min(100, Math.max(0, +e.target.value)) })} />%<small>{sum.rows[i].minor === undefined ? "" : show(sum.rows[i].minor!, money)}</small></> : <Amount id={"terms:pay-" + x.id} label={x.title + " amount"} cur={money} value={x.minor} set={v => pay(x.id, { minor: v })} />}
          <button className="link" onClick={() => { dropBox("terms:pay-" + x.id); pay(x.id, x.pct !== undefined ? { pct: undefined, minor: sum.rows[i].minor } : { pct: sum.total ? Math.round(((x.minor ?? 0) / sum.total) * 10000) / 100 : 0, minor: undefined }); }}>{x.pct !== undefined ? "Use an amount" : "Use %"}</button></span>
        <input value={x.when ?? ""} placeholder="When? For example: On delivery" aria-label={x.title + " is due"} onChange={e => pay(x.id, { when: e.target.value })} />
        <input type="date" value={x.due ?? ""} aria-label={x.title + " due date"} onChange={e => pay(x.id, { due: e.target.value || undefined })} />
        <button className="tdel" aria-label={"Remove " + x.title} onClick={() => { if ((x.state === "paid" || x.state === "partial") && !confirm(`You noted money for “${x.title}”. Removing it also removes that note. Remove it?`)) return; dropBox("terms:pay-" + x.id); set({ ...deal, pays: deal.pays.filter(y => y.id !== x.id) }); }}>✕</button></div>)}
      <button className="rbtn" onClick={() => set({ ...deal, pays: [...deal.pays, { id: uid(), title: deal.pays.length ? "Payment " + (deal.pays.length + 1) : "Advance", minor: undefined, state: "unpaid" }] })}>Add a payment</button>
      {sum.diff !== undefined && sum.diff !== 0 && <p className="twarn" role="status">The payments add up to {show(sum.planned!, money)}, but the price is {show(sum.total!, money)}. {sum.diff < 0 ? show(-sum.diff, money) + " is missing." : show(sum.diff, money) + " too much."}</p>}
      {deal.pays.length > 0 && !priced(p) && <p className="hint">Enter your price above and the amounts are worked out.</p>}
    </Fold>
    <Fold title="Other costs" now={deal.costs.length ? `${deal.costs.length} listed` : costs.length ? `${costs.length} mentioned in the chat` : "Hosting, domain and so on"}>
      {costs.map((m, i) => <div className="tsug" key={i}><span>{m.what}: {showSaid(m)}</span><button className="rbtn" onClick={() => set({ ...deal, costs: [...deal.costs, { id: uid(), what: m.what!, minor: m.minor, ...(m.cur ? { cur: m.cur } : sayCur), every: m.every === "month" || m.every === "year" ? m.every : "", by: "client", included: false, sure: m.approx ? "estimated" : "confirmed" }] })}>Add it</button></div>)}
      {deal.costs.map(c => <div className="trow tc" key={c.id}>
        <input value={c.what} list="costs" aria-label="What it is" onChange={e => cost(c.id, { what: e.target.value })} />
        <select value={c.cur} aria-label={c.what + " currency"} onChange={e => { const to = e.target.value; if (c.minor !== undefined && !c.guess && !confirm(`Nothing is converted. ${show(c.minor, c.cur)} becomes ${show(c.minor, to)}. Change the currency?`)) return; cost(c.id, { cur: to, guess: undefined }); }}>{CURRENCIES.map(x => <option key={x}>{x}</option>)}</select>
        <Amount id={"terms:cost-" + c.id} label={(c.what || "Other cost") + " cost"} cur={c.cur} placeholder="not known" value={c.minor} set={(v, bad) => cost(c.id, { minor: v, sure: bad ? c.sure : v === undefined ? "unknown" : c.sure === "unknown" ? "confirmed" : c.sure })} />
        <select value={c.every} aria-label="How often" onChange={e => cost(c.id, { every: e.target.value as Cost["every"] })}><option value="">once</option><option value="month">every month</option><option value="year">every year</option></select>
        <select value={c.included ? "in" : c.by} aria-label="Who pays" onChange={e => cost(c.id, e.target.value === "in" ? { included: true, by: "me" } : { included: false, by: e.target.value as Cost["by"] })}><option value="client">{who} pays</option><option value="me">I pay</option><option value="in">inside my price</option><option value="">not decided</option></select>
        <label className="tchk"><input type="checkbox" checked={c.sure === "estimated"} disabled={c.minor === undefined} onChange={e => cost(c.id, { sure: e.target.checked ? "estimated" : "confirmed" })} />estimate</label>
        <button className="tdel" aria-label={"Remove " + c.what} onClick={() => { dropBox("terms:cost-" + c.id); set({ ...deal, costs: deal.costs.filter(y => y.id !== c.id) }); }}>✕</button>
        {c.guess && c.minor !== undefined && <p className="twarn" role="status">The chat gives no currency for this. <button className="link" onClick={() => cost(c.id, { guess: undefined })}>Yes, it is {c.cur}</button> or choose another one.</p>}</div>)}
      <datalist id="costs">{EXPENSES.map(([, n]) => <option key={n} value={n} />)}</datalist>
      <button className="rbtn" onClick={() => set({ ...deal, costs: [...deal.costs, { id: uid(), what: "", cur: money, every: "", by: "client", included: false, sure: "unknown" }] })}>Add a cost</button>
      <p className="hint">These are kept apart from your price and never added to your total.</p>
    </Fold>
    <Fold title="Changes, support and handover" now={[deal.rounds && `${deal.rounds.n} round${deal.rounds.n === 1 ? "" : "s"} of changes`, deal.support && "support: " + deal.support].filter(Boolean).join(", ") || "Not set"}>
      <div className="tgrid">
        <label>Rounds of changes included<input type="number" min={0} max={50} value={deal.rounds?.n ?? ""} placeholder="not set" onChange={e => { if (e.target.value === "") dropBox("terms:round"); set({ ...deal, rounds: e.target.value === "" ? undefined : { ...deal.rounds, n: Math.max(0, Math.floor(+e.target.value)) } }); }} /></label>
        {deal.rounds && <><label>What counts as one round<input value={deal.rounds.means ?? ""} placeholder="One list with all your changes" onChange={e => set({ ...deal, rounds: { ...deal.rounds!, means: e.target.value || undefined } })} /></label>
          <label>Price of an extra round (only if you agree on one)<Amount id="terms:round" label="Price of an extra round" cur={money} placeholder="not set" value={deal.rounds.extra} set={v => set({ ...deal, rounds: { ...deal.rounds!, extra: v } })} /></label></>}
        <label>Support after delivery<input value={deal.support ?? ""} placeholder="30 days for bugs" onChange={e => set({ ...deal, support: e.target.value || undefined })} /></label>
        <label>Files, accounts and ownership<input value={deal.handover ?? ""} placeholder="You get all files after the final payment" onChange={e => set({ ...deal, handover: e.target.value || undefined })} /></label>
        <label>Anything else<input value={deal.terms ?? ""} placeholder="For example: work stops while content is missing" onChange={e => set({ ...deal, terms: e.target.value || undefined })} /></label>
      </div>
      <p className="hint">Write these in English or in {who}’s language. BriefReady does not give legal advice.</p>
    </Fold>
    {assumed.length > 0 && <Fold title="What you assume" now={`${assumed.length} line${assumed.length === 1 ? "" : "s"}`}>
      {assumed.map(x => <div className="tass" key={x.key}><label><span>{x.label}{x.firm && <em>asked as a question</em>}</span><input value={edits[x.key]?.text ?? x.text} onChange={e => setEdits({ ...edits, [x.key]: { ...edits[x.key], text: e.target.value } })} /></label>
        <span>{x.firm && <button className="link" onClick={() => setEdits({ ...edits, [x.key]: { ok: true } })}>This is my offer</button>}<button className="link" onClick={() => setEdits({ ...edits, [x.key]: { off: true } })}>Leave it out</button></span></div>)}
    </Fold>}
    {Object.values(edits).some(e => e.off) && <button className="link" onClick={() => setEdits(Object.fromEntries(Object.entries(edits).filter(([, e]) => !e.off)))}>Bring back the assumptions you left out</button>}
    {deal !== NO_DEAL && !priced(p) && deal.pays.length === 0 && <p className="hint">No price yet? You can still send it. {who} will see “to be agreed”.</p>}
  </section>);
}
