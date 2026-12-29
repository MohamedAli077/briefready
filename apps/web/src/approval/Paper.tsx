import type { ReactNode } from "react";
import { thing } from "../details";
import { METHOD, type Method } from "../deal/book";
import type { Agreement, CostLine } from "./agreement";
import { turned } from "../lang";

/** The agreement on paper (or saved as a PDF). Everything comes from the agreement itself, never from the project as it is now, so an old version always prints the same. */
export default function Paper({ a, at, by, how, n }: { a: Agreement; at?: string; by?: string; how?: Method; n: number }) {
  const who = a.who || "the client", project = a.project, Who = who.charAt(0).toUpperCase() + who.slice(1), from = a.from || "The freelancer";
  const list = (title: string, xs: ReactNode[]) => xs.length > 0 && <section><h2>{title}</h2><ul>{xs.map((x, i) => <li key={i}>{x}</li>)}</ul></section>;
  const line = (x: string, note = "", amount = "") => <><span>{turned(x, from.replace(/^The /, "the "), who)}{note && <small>{note}</small>}</span>{amount && <b>{amount}</b>}</>;
  const cost = (c: CostLine) => line(c.what, [c.included ? "Included in the price" : c.who === "client" ? `${Who} pays this separately` : c.who === "me" ? `${from} pays this` : "Who pays is still open", c.sure === "estimated" ? "an estimate" : ""].filter(Boolean).join(", "), c.amount ? c.amount + (c.every ? ` per ${c.every}` : "") : "Cost not known yet");
  return (<article className="agpdf">
    <h1>Scope agreement{n > 1 ? `, version ${n}` : ""}</h1>
    <p>{project ? `${project}. ` : ""}{a.kind ? `${a.kind}. ` : ""}{at ? `Approved ${at}.` : `Draft of ${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}. Not approved yet.`}</p>
    <dl><div><dt>{a.added?.length && a.total ? "Total price" : "Price"}</dt><dd>{(a.total && a.total !== a.price ? a.total : a.price) || "To be agreed"}</dd></div><div><dt>Ready by</dt><dd>{a.date || "To be agreed"}</dd></div></dl>
    {list(at ? "Agreed" : "What the client asked for", [...a.confirmed.map(x => line(x)), ...(a.limits ?? []).map(x => line(x)), ...a.provides.map(x => line(`${Who} provides: ${thing(x)}`))])}
    {list("Not included", (a.excluded ?? []).map(x => line(x)))}
    {list("For later, not in this price", (a.later ?? []).map(x => line(x)))}
    {list("Payments", (a.pays ?? []).map(p => line(p.title, [p.when, p.due && `Due: ${p.due}`].filter(Boolean).join(". "), p.amount)))}
    {list("How the price is made up", a.added?.length ? [...(a.price ? [line("First price", "", a.price)] : []), ...a.added.map(x => line(x.title, "Approved change", x.amount))] : [])}
    {list("Other costs", (a.costs ?? []).map(cost))}
    {list("Terms", (a.terms ?? []).map(x => line(x)))}
    {list(`Assumed, unless ${who} says otherwise`, a.assumed.map(x => line(x.label, x.text)))}
    {list("Still open", a.open.map(x => line(x.text, x.note)))}
    <footer><div><b>{from}</b><span>Prepared by</span></div><div><b>{at ? by || Who : " "}</b><span>{at ? `${METHOD[how ?? (by ? "link" : "old")].replace(/\bby you\b/, "by " + from)}, ${at}` : "Waiting for a yes"}</span></div></footer>
    {a.rebuilt && <p className="papernote">This approval is from before BriefReady kept an exact copy. The points are the ones that were approved. The names, the price and the date may not be what the client’s page showed then.</p>}
    {a.lang && a.lang !== "en" && <p className="papernote">The approval page opened in {a.lang === "hi" ? "Hindi" : "Telugu"} first. This is the English wording, which is the one that counts.</p>}
    <p className="papernote">{a.assumed.length > 0 ? `“You” on this page means ${who}. ` : ""}{at ? "This is a record of what two people agreed." : `This is a proposal. Nothing is agreed until ${who} says yes.`} It is not legal advice.</p>
  </article>);
}
