import { longDate } from "./book";

/**
 * Everything about a moved delivery date, in one place. The new date is the truth. A number of days is either what
 * the freelancer typed to get to that date, or it is counted from the two dates. It is never kept next to a date it does not fit.
 */
const pad = (n: number, l = 2) => String(n).padStart(l, "0");
const isoOf = (d: Date) => `${pad(d.getFullYear(), 4)}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
/** The most extra days that can be typed. */
export const MOST_DAYS = 999;
/** True for a day that exists, in this century. While a year is being typed the date box says 0002, 0020 and so on. */
export const realDay = (s?: string): boolean => !!s && /^20\d\d-\d\d-\d\d$/.test(s) && isoOf(new Date(s + "T00:00:00")) === s;

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"], MON = `(${MONTHS.join("|")})[a-z]*`;
const DAY = new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?: of)?[ ,-]+${MON}\\b|\\b${MON}\\.?[ ,-]+(\\d{1,2})(?!\\d)(?:st|nd|rd|th)?`, "g");
/** Words that make a date a guess, a condition or a range. */
const LOOSE = /\b(?:about|around|approx\w*|roughly|likely|maybe|perhaps|probably|tentativ\w*|if|unless|after|once|mid|early|late|end of|or so|between)\b|~|\b\d{1,2}(?:st|nd|rd|th)? ?(?:-|–|to|or|and) ?\d{1,2}(?:st|nd|rd|th)? [a-z]/;
/** "20 Jan 2027" as 2027-01-20. Without a year, as a guess or a condition, or when it can be read two ways, there is no answer. */
export function dayOf(s: string): string | undefined {
  const t = s.slice(0, 200).toLowerCase().replace(/\s+/g, " ").trim(); if (realDay(t)) return t;
  const years = new Set(t.match(/\b20\d\d\b/g)), days = new Set([...t.matchAll(DAY)].map(m => `${pad(MONTHS.indexOf(m[2] ?? m[3]) + 1)}-${pad(+(m[1] ?? m[4]))}`));
  if (years.size !== 1 || days.size !== 1 || LOOSE.test(t)) return;
  const day = `${[...years][0]}-${[...days][0]}`; return realDay(day) ? day : undefined;
}
/** Working days are Monday to Friday. Holidays are not known here, so they are never guessed. */
export function plusDays(date: string, n: number, working = false): string {
  const d = new Date(date + "T00:00:00");
  if (!working) { d.setDate(d.getDate() + n); return isoOf(d); }
  if (!(n > 0)) return isoOf(d);
  // Five working days are one week. Only the rest is counted day by day, so a very large number costs nothing.
  while (d.getDay() % 6 === 0) d.setDate(d.getDate() - 1);
  d.setDate(d.getDate() + Math.floor(n / 5) * 7);
  for (let left = n % 5; left > 0;) { d.setDate(d.getDate() + 1); if (d.getDay() % 6) left--; }
  return isoOf(d);
}
const utc = (s: string) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
/** Calendar days from one day to another. Less than zero when the second one is earlier. */
export const between = (a: string, b: string) => Math.round((utc(b) - utc(a)) / 864e5);

/** What was typed about the time. */
export interface Time { days?: number; working?: boolean; date?: string }
/** A date and a number of days are two ways to say one thing. The date that was chosen wins. */
export const oneWay = <T extends Time>(d: T): T => (d.date && (d.days !== undefined || d.working) ? { ...d, days: undefined, working: false } : d);
/** What is wrong with the time, in a sentence. "" when nothing is. */
export function timeStop(d: Time, oldDate: string): string {
  if (d.date) return realDay(d.date) ? "" : "Check the new date. The day or the year cannot be right.";
  if (d.days === undefined) return "Enter the extra time. Write 0 if the date stays the same.";
  if (d.days < 0) return "Extra days cannot be less than 0. To deliver earlier, choose the new date.";
  if (!Number.isInteger(d.days)) return "Write the extra days as a whole number.";
  if (d.days > MOST_DAYS) return `The most is ${MOST_DAYS} extra days. For a later date, choose the new date.`;
  return d.days && !dayOf(oldDate) ? "The agreed delivery date is not exact, so choose the new date yourself." : "";
}
/** The new delivery day, or nothing when the date stays or cannot be worked out. */
export function newDay(d: Time, oldDate: string): string | undefined {
  if (timeStop(d, oldDate)) return; if (d.date) return d.date;
  return d.days ? plusDays(dayOf(oldDate)!, d.days, d.working) : undefined;
}

/** The difference between two delivery dates. "moved" when there is a new date, but nobody can say by how much. */
export interface Span { way: "same" | "later" | "earlier" | "moved"; n: number; working: boolean }
/** Every page shows this, also for offers from before, so a number of days can never contradict the two dates next to it. */
export function spanOf(c: { days?: number; working?: boolean; oldDate: string; newDate: string }): Span {
  const a = dayOf(c.oldDate), b = dayOf(c.newDate), n = a && b ? between(a, b) : 0;
  if (c.oldDate === c.newDate || (a && a === b)) return { way: "same", n: 0, working: false };
  if (!a || !b) return { way: "moved", n: 0, working: false };
  if (c.working && c.days && c.days > 0 && c.days <= MOST_DAYS && plusDays(a, c.days, true) === b) return { way: "later", n: c.days, working: true };
  return { way: n > 0 ? "later" : "earlier", n: Math.abs(n), working: false };
}
export const daysText = (s: Span) => `${s.n} ${s.working ? "working " : ""}day${s.n === 1 ? "" : "s"}`;
/** The same in a sentence for the client: "5 days, new date 25 January 2027". */
export function timeText(s: Span, newDate: string): string {
  return s.way === "same" ? "none" : s.way === "later" ? `${daysText(s)}, new date ${newDate}` : s.way === "earlier" ? `none, new date ${newDate}, ${daysText(s)} earlier` : `new date ${newDate}`;
}
/** True for an offer from before, where the typed days and the chosen date say two different things. */
export const twoTimes = (o: Time, oldDate: string) => { const a = dayOf(oldDate); return !!a && realDay(o.date) && !!o.days && plusDays(a, Math.min(o.days, MOST_DAYS), o.working) !== o.date; };
export const longDay = (s?: string) => (s ? longDate(s) : "");
