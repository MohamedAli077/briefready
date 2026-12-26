import { useEffect, useMemo, useState } from "react";
import { longDate } from "./deal/book";
import { finances, months, percents, type Item, type Purse } from "./deal/finance";
import { show } from "./deal/money";
import { still } from "./motion";

/** Counts up once when the page opens or the currency changes. The last frame is always the exact amount. */
function Amount({ minor, cur }: { minor: number; cur: string }) {
  const [k, setK] = useState(() => (still() ? 1 : 0));
  useEffect(() => {
    if (still() || document.hidden) return setK(1);
    let f = 0; const t0 = performance.now(), tick = (t: number) => { const x = Math.min(1, (t - t0) / 800); setK(1 - Math.pow(1 - x, 3)); if (x < 1) f = requestAnimationFrame(tick); };
    f = requestAnimationFrame(tick); const sure = setTimeout(() => setK(1), 1000);
    return () => { cancelAnimationFrame(f); clearTimeout(sure); };
  }, [minor, cur]);
  return <><span aria-hidden="true">{show(k >= 1 ? minor : Math.round((minor * k) / 100) * 100, cur)}</span><span className="vh">{show(minor, cur)}</span></>;
}
const short = (minor: number, cur: string) => { const v = minor / 100, s = show(0, cur).replace(/0.*$/, ""), f = (n: number) => String(Math.round(n * 10) / 10); return s + (cur === "INR" ? (v >= 1e7 ? f(v / 1e7) + "Cr" : v >= 1e5 ? f(v / 1e5) + "L" : v >= 1000 ? f(v / 1000) + "k" : f(v)) : v >= 1e6 ? f(v / 1e6) + "M" : v >= 1000 ? f(v / 1000) + "k" : f(v)); };
const many = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

/** Received, still to come and late, as one bar. */
function Flow({ q }: { q: Purse }) {
  const parts = [["Received", q.received, "got"], ["Still to come", q.left - q.late, "wait"], ["Late", q.late, "late"]] as const, ps = percents(parts.map(p => p[1]));
  return (<section className="fhero" aria-label="Money at a glance">
    <div className="fbig"><span>Received</span><strong><Amount minor={q.received} cur={q.cur} /></strong><small>{q.deals ? <>{show(q.agreed, q.cur)} agreed in {many(q.deals, "project")}</> : "No agreed price yet"}</small></div>
    <div className="fflow"><div className="fbar" role="img" aria-label={parts.map((p, i) => `${p[0]} ${show(p[1], q.cur)}, ${ps[i]}%`).join(". ")}>
      {parts.map((p, i) => p[1] > 0 && <i key={p[0]} className={p[2]} style={{ flexGrow: Math.max(p[1], 1) }} title={`${p[0]}: ${show(p[1], q.cur)}`}>{ps[i] >= 12 ? ps[i] + "%" : ""}</i>)}{parts.every(p => !p[1]) && <i className="none" />}</div>
      <dl>{parts.map(p => <div key={p[0]}><dt><i className={"fdot " + p[2]} />{p[0]}</dt><dd>{show(p[1], q.cur)}</dd></div>)}</dl></div>
  </section>);
}

/** Click a month to see its payments. */
function Months({ q, open }: { q: Purse; open: (id: string) => void }) {
  const ms = useMemo(() => months(q.receipts), [q]), top = Math.max(...ms.map(m => m.minor)), best = ms.reduce((a, b) => (b.minor > a.minor ? b : a)), undated = q.receipts.filter(r => !r.on);
  const [pick, setPick] = useState<string | null>(null), m = ms.find(x => x.key === pick);
  return (<section className="fbox fmon"><h2>Money received</h2><p className="fsub">Last six months. Press a month to see its payments.</p>
    <div className="fcols">{ms.map((x, i) => <button key={x.key} aria-pressed={pick === x.key} aria-label={`${x.label}: ${show(x.minor, q.cur)}`} className={pick && pick !== x.key ? "dim" : ""} onClick={() => setPick(pick === x.key ? null : x.key)}>
      <span className="fcv">{x.minor > 0 && (x === best || pick === x.key || i === ms.length - 1) ? short(x.minor, q.cur) : ""}</span><i style={{ height: top ? `${Math.max(x.minor ? 3 : 0, (x.minor / top) * 100)}%` : 0, ["--i" as string]: i }} /><small>{x.label}</small></button>)}</div>
    {m && <ul className="flist fopen">{m.list.length ? m.list.map((r, i) => <li key={i}><button onClick={() => open(r.id)}><b>{r.client}</b><span>{r.title}, {r.on && longDate(r.on)}</span><strong>{show(r.minor, q.cur)}</strong></button></li>) : <li className="fnone">Nothing came in this month.</li>}</ul>}
    {undated.length > 0 && <p className="fsub">{show(undated.reduce((n, r) => n + r.minor, 0), q.cur)} has no date, so it is not in this chart.</p>}
    {q.ahead > 0 && <p className="fsub late">{show(q.ahead, q.cur)} is marked as received on a day that has not come yet, so it is not counted. Check the date in the project.</p>}
  </section>);
}

/** Which part of the money comes from whom. The fifth and later clients share one colour. */
function Who({ q, open }: { q: Purse; open: (id: string) => void }) {
  const paid = q.clients.filter(c => c.received > 0), first = paid.length > 6 ? paid.slice(0, 5) : paid.slice(0, 6), rest = paid.slice(first.length);
  const rows = [...first.slice(0, 5).map((c, i) => ({ name: c.name, minor: c.received, color: `var(--c${i})`, id: c.ids[0] as string | undefined })), ...(first.length > 5 || rest.length ? [{ name: first.length > 5 ? first[5].name : many(rest.length, "other client"), minor: [...first.slice(5), ...rest].reduce((n, c) => n + c.received, 0), color: "var(--ink2)", id: first[5]?.ids[0] }] : [])];
  const ps = percents(rows.map(r => r.minor)), [on, setOn] = useState(0), at = Math.min(on, rows.length - 1); let from = 0;
  if (!rows.length) return <section className="fbox"><h2>Who pays you</h2><p className="fnone">Note a payment in a project, and it shows here.</p></section>;
  const all = rows.reduce((n, r) => n + r.minor, 0);
  return (<section className="fbox fwho"><h2>Who pays you</h2><p className="fsub">{rows.length > 1 ? `${rows[0].name} is your biggest client, with ${ps[0]}% of the money you received.` : "All the money you received came from one client."}</p>
    <div className="fring"><div className="fsvg"><svg viewBox="0 0 120 120" aria-hidden="true">{rows.map((r, i) => { const p = (r.minor / all) * 100, a = from; from += p; const gap = rows.length > 1 ? Math.min(0.9, p / 3) : 0; return <circle key={r.name} cx="60" cy="60" r="48" pathLength={100} className={i === at ? "on" : ""} onMouseEnter={() => setOn(i)} style={{ stroke: r.color, strokeDasharray: `${p - gap} ${100 - p + gap}`, strokeDashoffset: -a, ["--i" as string]: i }} />; })}</svg><div><strong>{ps[at]}%</strong><span>{rows[at].name}</span></div></div>
      <ul>{rows.map((r, i) => <li key={r.name}><button disabled={!r.id} className={i === at ? "on" : ""} onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)} onClick={() => r.id && open(r.id)}><i style={{ background: r.color }} /><b>{r.name}</b><span>{show(r.minor, q.cur)}</span><em>{ps[i]}%</em></button></li>)}</ul></div>
  </section>);
}

export default function Finances({ items, open }: { items: Item[]; open: (id: string, step?: string) => void }) {
  const f = useMemo(() => finances(items), [items]), [cur, setCur] = useState(""), q = f.purses.find(p => p.cur === cur) ?? f.purses[0];
  if (!q) return <div className="ifirst fempty"><h2>No money noted yet</h2><p>Open a project, go to Approve, and enter the price and the payments. This page then adds up all your clients by itself.</p></div>;
  const sum = (xs: { minor: number }[]) => xs.reduce((n, x) => n + x.minor, 0), extra = sum(q.extra.approved), known = q.extra.approved.every(x => x.got !== undefined), got = q.extra.approved.reduce((n, x) => n + (x.got ?? 0), 0), off = q.extra.approved.reduce((n, x) => n + (x.off ?? 0), 0), due = q.extra.approved.reduce((n, x) => n + Math.max(0, x.minor - (x.off ?? 0) - (x.cut ?? 0) - (x.got ?? 0)), 0), cut = q.extra.approved.reduce((n, x) => n + (x.cut ?? 0), 0), unsent = sum(q.extra.unsent), wait = q.extra.waiting.reduce((n, x) => n + x.minor, 0), worth = f.worth[q.cur] ?? 0, most = Math.max(extra, wait, unsent, worth, 1);
  const bars = [["Approved extra work", extra, "got", `${many(q.extra.approved.length, "request")}${extra && known ? (due === 0 && got > 0 ? ", all received" : `, ${show(got, q.cur)} received, ${show(due, q.cur)} to come`) : ""}${off ? `, ${show(off, q.cur)} not charged or paid back` : ""}${cut ? `, ${show(cut, q.cur)} taken off by a later lower price` : ""}`], ["Waiting for a yes", wait, "wait", many(q.extra.waiting.length, "offer")], ...(unsent ? [["Offers not sent yet", unsent, "wait", many(q.extra.unsent.length, "offer")] as const] : []), ["Done for free", worth, "late", `${many(q.free.length, "request")}${q.hoursFree ? `, ${many(q.hoursFree, "hour")}` : ""}`]] as const;
  const quotes = q.quotes.reduce((n, x) => n + x.minor, 0);
  return (<div className="fin" key={q.cur}>
    {f.purses.length > 1 && <div className="itabs fcur" role="group" aria-label="Currency">{f.purses.map(p => <button key={p.cur} aria-pressed={p === q} className={p === q ? "on" : ""} onClick={() => setCur(p.cur)}>{p.cur} <span>{p.lines.length}</span></button>)}<small>Currencies are never added together.</small></div>}
    <Flow q={q} />
    <div className="fgrid"><Months q={q} open={id => open(id, "3")} /><Who q={q} open={id => open(id, "3")} /></div>
    <div className="fgrid">
      <section className="fbox"><h2>Payments to collect</h2><p className="fsub">{q.late ? `${show(q.late, q.cur)} is late. Late ones come first.` : q.dues.length ? "Nothing is late." : "Nobody owes you anything."}</p>
        {q.dues.length > 0 && <ul className="flist">{q.dues.slice(0, 6).map((d, i) => <li key={i}><button onClick={() => open(d.id, "3")}><b>{d.client}</b><span>{d.title}{d.due ? `, ${d.late ? "was due" : "due"} ${longDate(d.due)}` : d.when ? `, ${d.when.charAt(0).toLowerCase() + d.when.slice(1)}` : ""}</span><strong>{show(d.minor, q.cur)}{d.late && <em>Late</em>}</strong></button></li>)}</ul>}
        {q.dues.length > 6 && <p className="fsub">And {q.dues.length - 6} more in the table below.</p>}
        {q.loose > 0 && <p className="fsub">{show(q.loose, q.cur)} came in without saying which payment it was for. Until you note it on a payment, the late ones are shown as open.</p>}</section>
      <section className="fbox"><h2>Extra work</h2><p className="fsub">{f.asked ? `${many(f.asked, "extra request")} in all your projects${f.declined ? `, ${f.declined} declined` : ""}.` : "No extra requests noted yet."}</p>
        <ul className="fext">{bars.map(([t, m, c, n], i) => <li key={t}><span><b>{t}</b><small>{n}</small></span><div><i className={c} style={{ width: `${(m / most) * 100}%`, ["--i" as string]: i }} /></div><strong>{c === "late" ? (m ? "about " + show(m, q.cur) : q.hoursFree ? "No hourly rate" : show(0, q.cur)) : show(m, q.cur)}</strong></li>)}</ul>
        {worth > 0 && <p className="fsub">Free work is your own hours at your own hourly rate. It is an estimate, not money you lost.</p>}
        {q.extra.credit > 0 && <p className="fsub">{show(q.extra.credit, q.cur)} was taken off for work that was removed.</p>}</section>
    </div>
    {f.soon.length > 0 && <section className="fbox"><h2>Delivery dates</h2><ul className="fsoon">{f.soon.slice(0, 6).map(s => <li key={s.id}><button onClick={() => open(s.id, "3")} className={s.days < 0 ? "bad" : ""}><b>{s.days < 0 ? `${many(-s.days, "day")} ago` : s.days === 0 ? "Today" : s.days === 1 ? "Tomorrow" : `In ${s.days} days`}</b><span>{s.client}</span></button></li>)}</ul></section>}
    <section className="fbox ftab"><h2>All clients</h2><div className="fscroll" tabIndex={0} role="region" aria-label="All clients, table"><table><thead><tr><th>Client</th><th>Agreed</th><th>Received</th><th>Still to come</th><th>Late</th><th>Share</th></tr></thead>
      <tbody>{(() => { const ps = percents(q.clients.map(c => c.received)); return q.clients.map((c, i) => <tr key={c.name}><th><button className="link" onClick={() => open(c.ids[0], "3")}>{c.name}</button>{c.ids.length > 1 && <small>{c.ids.length} projects</small>}</th><td>{c.agreed ? show(c.agreed, q.cur) : "–"}</td><td>{show(c.received, q.cur)}</td><td>{show(c.left - c.late, q.cur)}</td><td className={c.late ? "bad" : ""}>{show(c.late, q.cur)}</td><td>{ps[i]}%</td></tr>); })()}</tbody>
      <tfoot><tr><th>Total</th><td>{show(q.agreed, q.cur)}</td><td>{show(q.received, q.cur)}</td><td>{show(q.left - q.late, q.cur)}</td><td>{show(q.late, q.cur)}</td><td /></tr></tfoot></table></div></section>
    <div className="fnotes">
      {quotes > 0 && <p>{show(quotes, q.cur)} is quoted in {many(q.quotes.length, "project")} but not agreed yet, so it is not counted.</p>}
      {q.over > 0 && <p>{show(q.over, q.cur)} came in above an agreed price.</p>}
      {f.open.length > 0 && <p>No total for {f.open.map(o => `${o.client} (${o.why.charAt(0).toLowerCase() + o.why.slice(1)})`).join(", ")}.</p>}
      {f.cancelled > 0 && <p>{many(f.cancelled, "cancelled project")}: only the money that came in is counted.</p>}
      {f.copies > 0 && <p>{many(f.copies, "copy").replace("copys", "copies")} of the same project {f.copies === 1 ? "is" : "are"} counted once. The project itself counts, not the older version. Delete the project if the older version should count.</p>}
      {q.clients.some(c => c.ids.length > 1) && <p>Projects whose client has the same name are added together.</p>}
      <p>These are the payments you noted yourself. BriefReady does not check them with a bank.</p>
    </div>
  </div>);
}
