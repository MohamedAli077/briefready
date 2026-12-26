import type { ReactNode } from "react";
import type { Agreement, ChangeLines, CostLine } from "./agreement";
import { spanOf } from "../deal/schedule";

/** t is fixed wording, L is a line of the agreement. On the client's page both follow the client's language. */
export interface Say { t: (en: string, ...x: (string | number)[]) => string; L: (line: string) => ReactNode; /** Set on the freelancer's own card: the client's name as shown there. */ who?: string }

const costNote = (c: CostLine, { t, who }: Say) => [
  c.included ? t("Included in the price") : c.who === "client" ? (who ? `${who} pays this separately` : t("You pay this separately")) : c.who === "me" ? (who ? "You pay this" : t("Paid by the person doing the work")) : t("Who pays is still open"),
  c.sure === "estimated" ? t("An estimate") : ""].filter(Boolean).join(". ");
const costAmount = (c: CostLine, { t }: Say) => (c.amount ? c.amount + (c.every ? " " + t(c.every === "month" ? "per month" : "per year") : "") : t("Cost not known yet"));

/** What is confirmed: work, limits and what the client provides. */
export function Agreed({ a, say, provides }: { a: Agreement; say: Say; provides: (x: string) => ReactNode }) {
  const { L } = say;
  return <>{[...a.confirmed, ...(a.limits ?? [])].map((x, i) => <li key={i}><span>{L(x)}</span><i aria-hidden="true">✓</i></li>)}{a.provides.map((x, i) => <li key={"p" + i}><span>{provides(x)}</span><i aria-hidden="true">✓</i></li>)}</>;
}
/** Everything about money, limits and terms, in the same order for both sides. */
export function Terms({ a, say }: { a: Agreement; say: Say }) {
  const { t, L } = say;
  const list = (title: string, xs: ReactNode[], cls = "") => (xs.length > 0 && <><h3 className={"asec " + cls}>{t(title)} <b>{xs.length}</b></h3><ul className="alines">{xs}</ul></>);
  return (<>
    {list("Not included", (a.excluded ?? []).map((x, i) => <li key={i} className="no"><span>{L(x)}</span><i aria-hidden="true">✕</i></li>))}
    {list("For later, not in this price", (a.later ?? []).map((x, i) => <li key={i} className="as"><span>{L(x)}</span></li>))}
    {list("Payments", (a.pays ?? []).map((p, i) => <li key={i}><span>{L(p.title)}{(p.when || p.due) && <small>{p.when && L(p.when)}{p.when && p.due && ". "}{p.due && <>{t("Due:")} {L(p.due)}</>}</small>}</span>{p.amount && <b className="amt">{p.amount}</b>}</li>))}
    {list("Other costs", (a.costs ?? []).map((c, i) => <li key={i}><span>{L(c.what)}<small>{costNote(c, say)}</small></span><b className="amt">{costAmount(c, say)}</b></li>))}
    {list("Terms", (a.terms ?? []).map((x, i) => <li key={i}><span>{L(x)}</span></li>))}
  </>);
}
/** The approved changes under the price, so the total can be followed. */
export function Added({ a, say }: { a: Agreement; say: Say }) {
  if (!a.added?.length && !a.total) return null;
  return (<ul className="alines sums">{!!a.added?.length && a.price && <li className="as"><span>{say.t("First price")}</span><b className="amt">{a.price}</b></li>}{(a.added ?? []).map((x, i) => <li key={i} className="as"><span>{say.L(x.title)}<small>{say.t("Approved change")}</small></span><b className="amt">{x.amount}</b></li>)}{a.total && <li><span><b>{say.t("Total")}</b></span><b className="amt">{a.total}</b></li>}</ul>);
}
/** What one change does: the work, the price and the date, old next to new. */
export function ChangeBox({ c, say }: { c: ChangeLines; say: Say }) {
  const { t, L } = say, span = spanOf(c);
  const row = (title: string, was: ReactNode, now: ReactNode, same: boolean) => <div className="cgr"><span>{t(title)}</span>{same ? <b>{now}<small>{t("Stays the same")}</small></b> : <b>{was && <s>{was}</s>}{now}</b>}</div>;
  return (<section className="cgb" aria-label={t("What changes")}>
    {(c.added.length > 0 || c.removed.length > 0 || c.modified.length > 0) && <ul className="alines">
      {c.added.map((x, i) => <li key={"a" + i}><span>{L(x)}</span><em className="tag add">{t("Added")}</em></li>)}
      {c.modified.map((m, i) => <li key={"m" + i}><span>{L(m.now)}{m.was && <small>{t("Before:")} {L(m.was)}</small>}</span><em className="tag am">{t("Changed")}</em></li>)}
      {c.removed.map((x, i) => <li key={"r" + i} className="no"><span><s>{L(x)}</s></span><em className="tag op">{t("Removed")}</em></li>)}</ul>}
    <div className="cgr"><span>{t(c.less ? "Price goes down by" : "Extra cost")}</span><b>{c.cost || t("No extra charge")}</b></div>
    {c.newTotal && row("New total", c.oldTotal, c.newTotal, c.oldTotal === c.newTotal)}
    {c.pays?.map((p, i) => <div className="cgr" key={"p" + i}><span>{L(p.title)}</span><b><s>{p.was}</s>{p.now}</b></div>)}
    {(c.newDate || c.oldDate) && row("Ready by", L(c.oldDate), L(c.newDate), c.oldDate === c.newDate)}
    {span.n > 0 && <div className="cgr"><span>{t(span.way === "earlier" ? "Earlier by" : "Extra time")}</span><b>{t(span.working ? "{0} working days" : span.n === 1 ? "{0} day" : "{0} days", span.n)}</b></div>}
  </section>);
}
