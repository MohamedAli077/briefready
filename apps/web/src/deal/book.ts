import type { Handin } from "./handin";
import type { Agreement } from "../approval/agreement";
import { last } from "../details";
import type { Requirement } from "../types";
import { share, show } from "./money";

/** The commercial side of a project. Everything here was typed or confirmed by a person, never made up by a rule or the AI. */
export type PriceKind = "fixed" | "hour" | "day" | "month" | "unit" | "estimate" | "range" | "free";
export interface Price { kind: PriceKind; minor: number; max?: number; cur: string; count?: number; unit?: string; /** The client named an amount without a currency, and the freelancer has not confirmed this one yet. */ guess?: boolean }
export type PayState = "unpaid" | "partial" | "paid" | "waived" | "refunded";
/** "got", "on", "ref" and "note" are what the freelancer reports. Nobody has checked them. */
export interface Pay { id: string; title: string; minor?: number; pct?: number; due?: string; when?: string; state: PayState; got?: number; on?: string; /** Money that came earlier for the same payment. It is part of "got". */ parts?: { minor: number; on?: string }[]; ref?: string; note?: string; order?: string }
export interface Cost { id: string; what: string; minor?: number; cur: string; every: "" | "month" | "year"; by: "client" | "me" | ""; included: boolean; sure: "confirmed" | "estimated" | "unknown"; /** As in Price. */ guess?: boolean }
/** Included rounds of changes. One round is one collected list of feedback, not one message. */
export interface Rounds { n: number; means?: string; extra?: number }
/** What an approved change added to the price. */
export interface Added { id: string; title: string; minor: number }
export interface Deal { price?: Price; pays: Pay[]; costs: Cost[]; rounds?: Rounds; added: Added[]; support?: string; handover?: string; terms?: string; /** The currency of paid changes when no price was ever set. */ cur?: string }
export const NO_DEAL: Deal = { pays: [], costs: [], added: [] };
/** The one currency of the price, the payments and the changes. "" when nobody chose one. */
export const moneyOf = (d?: Deal) => d?.price?.cur || d?.cur || "";
/** An empty amount box is not a price of zero. Working for nothing is its own choice. */
export const priced = (p?: Price): boolean => !!p && (p.kind === "free" || p.minor > 0);

/** How a yes reached the freelancer. "old" is an approval from before BriefReady recorded this. */
export type Method = "link" | "message" | "phone" | "person" | "told" | "old";
export const METHOD: Record<Method, string> = { link: "Approved through the link", message: "Approved in a message, recorded by you", phone: "Approved on a phone call, recorded by you", person: "Approved in person, recorded by you", told: "Marked as approved by you", old: "Approved earlier. How is not recorded" };
/** One approved version. It is never edited after it is made. */
export interface Version {
  id: string; n: number; at: string; ts: number; by?: string; method: Method; note?: string;
  reqs: Requirement[]; deal?: Deal;
  /** Exactly what the client saw. Absent for approvals from before this was kept. */
  agreement?: Agreement;
  /** In a sentence, what this version changed. */
  what: string; order?: string;
}
export type OrderState = "draft" | "sent" | "approved" | "declined" | "asked" | "withdrawn" | "old";
export interface OrderItem { kind: string; label: string; quote: string; was?: string; start?: number }
/** A change the client asked for, with its price and time. It changes nothing until the client agrees to it. */
export interface Order {
  id: string; ts: number; msg: string; title: string; items: OrderItem[];
  /** The version it changes. Null when nothing was approved yet. */
  base: string | null;
  /** Undefined means not known yet, which is not the same as free. */
  cost?: number; free?: boolean; /** Only what was typed as days. With a chosen date it stays empty. */ days?: number; working?: boolean; date?: string; hours?: number;
  state: OrderState; token?: string; key?: string; sentAt?: number; next?: { reqs: Requirement[]; deal: Deal; agreement: Agreement }; by?: string; at?: string; note?: string; billed?: boolean;
  /** A new date because of late items: which ones, and up to which day. */
  lost?: { id: string; to: string }[];
}
export type WaitState = "pending" | "partial" | "received" | "dropped";
/** Something the work is waiting for. */
export interface Wait { id: string; what: string; who: string; due?: string; got?: string; state: WaitState; blocks: boolean; item?: string; quote?: string; dueText?: string;
  /** The client agreed to a new date for the days lost up to here. They are never counted again. */
  counted?: string }
export interface Round { id: string; at: string; what: string; order?: string }
export interface Mark { state: "doing" | "sent" | "accepted" | "changes"; at: string; /** "link" when the client answered through the link. */ how?: string; by?: string; missing?: boolean }
export interface LifeStep { id: string; ts: number; kind: "paused" | "resumed" | "cancelled" | "closed" | "reopened" | "restarted"; why: string; note?: string }
export interface Log { ts: number; text: string; who: "you" | "client" | "app"; how?: string; v?: number }
export interface Person { name: string; role: string; about: string[] }
export interface Book {
  /** The project this one is an older version or a second copy of. */ copy?: string;
  v: 1; deal: Deal; versions: Version[]; orders: Order[]; waits: Wait[]; rounds: Round[]; marks: Record<string, Mark>; life: LifeStep[]; log: Log[]; people: Person[];
  /** Money that came in without a payment plan. The freelancer's own note: it is no part of the agreement and never changes it. */
  cash?: Pay;
  /** Finished work the client was asked to check through a link. */
  handins: Handin[];
  /** The freelancer's own correction of how a request was sorted, by its quote. */
  sorted: Record<string, string>;
  /** Assumptions the freelancer reworded, confirmed or removed, by decision. */
  assume: Record<string, { text?: string; off?: boolean; ok?: boolean }>;
  /** Their hourly rate, only for the estimate of extra effort. */
  rate?: number;
  /** Decisions that do not apply to this project, with the reason. */
  na: Record<string, string>;
}
export const newBook = (): Book => ({ v: 1, deal: NO_DEAL, versions: [], orders: [], waits: [], rounds: [], marks: {}, life: [], log: [], people: [], handins: [], sorted: {}, assume: {}, na: {} });
/** Fills in whatever an older or damaged save does not have. */
export function bookOf(b: Partial<Book> | undefined): Book {
  const n = newBook(); if (!b || typeof b !== "object") return n;
  const list = <T,>(x: T[] | undefined) => (Array.isArray(x) ? x : []);
  return { ...n, ...b, v: 1, deal: { ...NO_DEAL, ...(b.deal ?? {}), pays: list(b.deal?.pays), costs: list(b.deal?.costs), added: list(b.deal?.added) }, versions: list(b.versions), orders: list(b.orders), waits: list(b.waits), rounds: list(b.rounds), life: list(b.life), log: list(b.log), people: list(b.people), handins: list(b.handins), marks: b.marks ?? {}, sorted: b.sorted ?? {}, assume: b.assume ?? {}, na: b.na ?? {} };
}
const SITE = ["All final files", "Website and admin logins", "Domain and hosting in the client’s name", "Source code", "Short how-to for the client", "Backup"];
const HAND: Record<string, string[]> = {
  app: ["All final files", "Store and admin logins", "Source code", "Short how-to for the client", "Backup"],
  ml: ["All final files", "Source code", "Data and trained model", "Short how-to for the client"],
  logo: ["All final files", "Editable source files", "Fonts and colours used"],
  video: ["All final files", "Editable project files", "Music and clip licences"],
  marketing: ["All final files", "Page and ad account access given back", "Last report"],
  content: ["All final files", "Sources and image rights"],
};
/** What to hand over for this kind of work. Something already ticked stays on the list when the type changes. */
export const handList = (type: string, ticked: (k: string) => boolean): string[] => { const own = HAND[type] ?? SITE; return [...own, ...[...new Set([SITE, ...Object.values(HAND)].flat())].filter(k => !own.includes(k) && ticked(k))]; };
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const isEmptyBook = (b: Book) => JSON.stringify(b) === JSON.stringify(newBook());

export interface Total { minor?: number; cur: string; approx: boolean; /** The sum in words, when it is not just one number. */ basis?: string }
const S = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
/** The fee for the agreed work without later changes. A rate without a number of hours, months or pieces has no total. */
export function baseTotal(p?: Price): Total {
  if (!p || !priced(p)) return { cur: p?.cur ?? "", approx: false };
  if (p.kind === "free") return { minor: 0, cur: p.cur, approx: false };
  if (p.kind === "fixed" || p.kind === "estimate") return { minor: p.minor, cur: p.cur, approx: p.kind === "estimate" };
  const all = p.kind === "range" || !p.count || p.count < 0 ? NaN : Math.round(p.minor * p.count);
  if (!p.count || !Number.isSafeInteger(all)) return { cur: p.cur, approx: false };
  return { minor: all, cur: p.cur, approx: false, basis: `${show(p.minor, p.cur)} × ${S(p.count, p.kind === "unit" ? p.unit || "piece" : p.kind)}` };
}
/** With the approved changes. Other expenses are never added in, because they are not the freelancer's fee. */
export function totalOf(d: Deal): Total { const b = baseTotal(d.price); return b.minor === undefined ? b : { ...b, minor: b.minor + d.added.reduce((n, a) => n + a.minor, 0) }; }

export function priceText(p?: Price): string {
  if (!p || !priced(p)) return "";
  const m = show(p.minor, p.cur), per = p.kind === "unit" ? p.unit || "piece" : p.kind, t = baseTotal(p);
  switch (p.kind) {
    case "free": return "No charge";
    case "fixed": return m;
    case "estimate": return `About ${m} (estimate)`;
    case "range": return `${m} to ${show(p.max ?? p.minor, p.cur)}`;
    default: return `${m} per ${per}${p.count && t.minor !== undefined ? ` × ${p.count} = ${show(t.minor, p.cur)}` : ""}`;
  }
}

/** The money of one payment, each arrival with its own day. A day that has not come yet is not money received: "ahead" names it. */
export function came(p: Pay, minor: number | undefined, today: string): { got: number; ahead: number; list: { minor: number; on?: string }[] } {
  const all = p.state === "paid" ? p.got ?? minor ?? 0 : p.state === "partial" ? p.got ?? 0 : 0, parts = p.parts ?? [], before = parts.reduce((n, x) => n + x.minor, 0); let room = all;
  // A total that was corrected to less than its parts: the earliest ones keep their day, the last ones shrink.
  const list = [...parts.map(x => { const minor = Math.min(room, x.minor); room -= minor; return { ...x, minor }; }), { minor: Math.max(0, all - before), on: p.on }].filter(x => x.minor > 0), here = list.filter(x => !x.on || x.on <= today), got = here.reduce((n, x) => n + x.minor, 0);
  return { got, ahead: all - got, list: here };
}
/** Every arrival of a payment, the last one included, so each can be corrected on its own. */
export const arrivals = (p: Pay): { minor: number; on?: string }[] => { const parts = p.parts ?? []; return [...parts, { minor: Math.max(0, (p.got ?? 0) - parts.reduce((n, x) => n + x.minor, 0)), on: p.on }]; };
/** The same payment after its arrivals were corrected. The total is always their sum. */
export function withArrivals(list: { minor: number; on?: string }[], full?: number): Partial<Pay> {
  const got = list.reduce((n, x) => n + x.minor, 0), end = list[list.length - 1], parts = list.slice(0, -1);
  if (!end || !got && list.length < 2) return { state: "unpaid", got: undefined, on: undefined, parts: undefined };
  return { state: full !== undefined && got >= full ? "paid" : "partial", got, on: end.on, parts: parts.length ? parts : undefined };
}
export interface PayRow { pay: Pay; minor?: number; left: number; late: boolean }
export interface PaySum { rows: PayRow[]; /** Sum of the plan, when every part has an amount. */ planned?: number; total?: number; diff?: number; received: number; /** Noted as received on a day that has not come yet. */ ahead: number; /** Open payments ask for this much more than is owed, because money came in that belongs to none of them. */ loose: number; left?: number; /** Came in above what the agreement asks for now. */ over: number; cur: string }
/** Works out every payment in whole paise. Percentages that make 100% add up to the price exactly: the last one takes the rounding. */
export function paySum(d: Deal, today = new Date()): PaySum {
  const base = baseTotal(d.price).minor, total = totalOf(d).minor, cur = moneyOf(d), own = d.pays.filter(p => p.pct !== undefined);
  const full = base !== undefined && own.length > 1 && Math.round(own.reduce((n, p) => n + p.pct! * 100, 0)) === 10000;
  let given = 0, ahead = 0, received = 0; const now = iso(today);
  const rows = d.pays.map((pay): PayRow => {
    let minor = pay.minor;
    if (pay.pct !== undefined) { minor = base === undefined ? undefined : full ? (pay === last(own) ? base - given : Math.min(share(base, pay.pct), base - given)) : share(base, pay.pct); given += minor ?? 0; }
    const c = came(pay, minor, now), got = c.got; ahead += c.ahead; received += got;
    const left = pay.state === "waived" || pay.state === "refunded" ? 0 : Math.max(0, (minor ?? 0) - got);
    return { pay, minor, left, late: left > 0 && !!pay.due && pay.due < now };
  });
  const known = rows.length > 0 && rows.every(r => r.minor !== undefined), planned = known ? rows.reduce((n, r) => n + r.minor!, 0) : undefined;
  const off = rows.reduce((n, r) => n + (r.pay.state === "waived" || r.pay.state === "refunded" ? r.minor ?? 0 : 0), 0);
  const left = total === undefined ? undefined : Math.max(0, total - off - received), open = rows.reduce((n, r) => n + r.left, 0);
  return { rows, ahead, loose: left === undefined ? 0 : Math.max(0, open - left), planned, total, diff: planned !== undefined && total !== undefined ? planned - total : undefined, received, left, over: total === undefined ? 0 : Math.max(0, received - Math.max(0, total - off)), cur };
}
/** The payments of the agreement, and the money that came in without a plan. */
export const withCash = (d: Deal, cash?: Pay): Deal => (cash?.got ? { ...d, pays: [...d.pays, { ...cash, minor: cash.got }] } : d);
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** "20 January 2027" from "2027-01-20". */
export const longDate = (s: string) => { const d = new Date(s + "T00:00:00"); return isNaN(+d) ? s : d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }); };

/** Only what the client agrees to. Which payments have arrived is the freelancer's own note and never re-opens an approval. */
export const termsOf = (d: Deal) => JSON.stringify([d.price && priced(d.price) ? [d.price.kind, d.price.minor, d.price.max ?? null, d.price.cur, d.price.count ?? null, d.price.unit ?? ""] : null, d.pays.map(p => [p.title, p.minor ?? null, p.pct ?? null, p.due ?? "", p.when ?? ""]), d.costs.map(({ id: _, guess: _g, ...c }) => c), d.rounds ?? null, d.added.map(a => [a.title, a.minor]), d.support ?? "", d.handover ?? "", d.terms ?? ""]);
export const hasTerms = (d: Deal) => termsOf(d) !== termsOf(NO_DEAL);
export const scopeOf = (rs: Requirement[]) => JSON.stringify(rs.map(r => [r.text, r.status]));

/** The version that counts now: the last one that was approved. */
export const active = (b: Book): Version | undefined => last(b.versions);
/** Adds a version. The same answer arriving twice adds nothing. */
export function addVersion(b: Book, v: Omit<Version, "n">): Book {
  if (b.versions.some(x => x.id === v.id)) return b;
  return { ...b, versions: [...b.versions, { ...v, n: (active(b)?.n ?? 0) + 1 }] };
}
/** Projects approved before versions existed get their approval as V1, with only what was really recorded. */
export function withOldApproval(b: Book, signed?: { at: string; reqs: Requirement[]; by?: string }): Book {
  if (!signed?.reqs || b.versions.length) return b;
  return { ...b, versions: [{ id: "first", n: 1, at: signed.at, ts: 0, by: signed.by, method: signed.by ? "link" : "old", reqs: signed.reqs, what: "First approved scope" }] };
}
export const say2 = (b: Book, text: string, who: Log["who"], how?: string, ts = Date.now()): Book => ({ ...b, log: [...b.log, { ts, text, who, how, v: active(b)?.n }].slice(-400) });
