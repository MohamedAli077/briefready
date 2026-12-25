import type { Agreement } from "../approval/agreement";
import { active, moneyOf, totalOf, type Book } from "./book";
import { creep } from "./orders";
import { daysText, spanOf } from "./schedule";
import { show } from "./money";

const points = (a: Agreement) => a.confirmed.length + a.provides.length + (a.limits?.length ?? 0);
const s = (n: number) => `${n} point${n === 1 ? "" : "s"}`;
/** Original, revised and change for the price, the date and the work. "" means not filled in yet. All of it comes from the offer the client would get. */
export function compareRows(was: Agreement, next: Agreement, need = ""): [string, string, string, string, "more" | "less" | ""][] {
  const c = next.change; if (!c) return [];
  const span = spanOf(c), days = span.way === "same" ? "Same date" : span.way === "moved" ? "New date" : (span.way === "later" ? "+" : "−") + daysText(span);
  const what = [...c.added.map(x => "+ " + x), ...c.removed.map(x => "− " + x), ...c.modified.map(m => "Changed: " + m.now)];
  return [
    ["Price", c.oldTotal || "Not set", need ? "" : c.newTotal || "Not set", need ? "" : c.cost ? (c.less ? "−" : "+") + c.cost : "No extra charge", c.cost ? (c.less ? "less" : "more") : ""],
    ["Delivery", c.oldDate || "Open", need ? "" : c.newDate || "Open", need ? "" : days, span.way === "same" ? "" : span.way === "earlier" ? "less" : "more"],
    ["Agreed work", s(points(was)), s(points(next)), what.join(", ") || "Same work", what.length ? "more" : ""],
    ...(need ? [] : c.pays ?? []).map(p => [p.title, p.was, p.now, "−" + p.by, "less"] as [string, string, string, string, "less"]),
  ];
}
/** What was agreed, what it becomes, and the difference. */
export default function Compare({ was, next, need }: { was?: Agreement; next?: Agreement; /** Set while the price or the time is still missing. */ need?: string }) {
  if (!was || !next?.change) return null;
  const rows = compareRows(was, next, need);
  return (<table className="cmp"><caption className="vh">The agreement before and after this change</caption><thead><tr><td /><th scope="col">Original</th><th scope="col">Revised</th><th scope="col">Change</th></tr></thead>
    <tbody>{rows.map(([k, was, now, diff, tone]) => <tr key={k}><th scope="row">{k}</th><td data-l="Original">{was}</td><td data-l="Revised"><b key={now}>{now || <span className="wait">Not filled in yet</span>}</b></td><td data-l="Change" className={tone}>{diff || "—"}</td></tr>)}</tbody></table>);
}

/** The first price and every paid change after it, in one bar. Only shown when all the amounts are known. */
export function Grown({ book }: { book: Book }) {
  const cur = moneyOf(active(book)?.deal), first = book.versions[0]?.deal, start = first && totalOf(first).minor, paid = creep(book).approved.filter(o => (o.cost ?? 0) > 0), end = active(book)?.deal && totalOf(active(book)!.deal!).minor;
  if (!start || !end || !paid.length || start + paid.reduce((n, o) => n + o.cost!, 0) !== end) return null;
  return (<figure className="grown"><div aria-hidden="true"><i style={{ flexGrow: start }} />{paid.map(o => <i key={o.id} className="more" style={{ flexGrow: o.cost }} title={o.title} />)}</div>
    <figcaption><span>First price <b>{show(start, cur)}</b></span>{paid.map(o => <span key={o.id} className="more">{o.title} <b>+{show(o.cost!, cur)}</b></span>)}<span>Now <b>{show(end, cur)}</b></span></figcaption></figure>);
}
