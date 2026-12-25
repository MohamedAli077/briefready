import { longDate, type Wait } from "./book";
import { dayOf, plusDays } from "./orders";

export type WaitLook = "waiting" | "late" | "part" | "here" | "dropped";
export const lookOf = (w: Wait, today: string): WaitLook => (w.state === "dropped" ? "dropped" : w.state === "received" ? "here" : w.due && w.due < today ? "late" : w.state === "partial" ? "part" : "waiting");
const gap = (a: string, b: string, working: boolean) => { if (b <= a) return 0; let n = 0, d = a; while (d < b && n < 4000) { d = plusDays(d, 1); if (!working || new Date(d + "T00:00:00").getDay() % 6) n++; } return n; };
export interface Delay { days: number; from: Wait[]; date?: string; /** Something has still not arrived, so this number can grow. */ open: boolean }
/**
 * How long blocking items held up the work. Days when two things were late at the same time count once.
 * It only suggests a date. The agreed date moves when the client says yes to it.
 */
export function delayOf(ws: Wait[], agreed: string, today: string, working = false): Delay {
  const from = (w: Wait) => (w.counted && w.counted > w.due! ? w.counted : w.due!), late = ws.filter(w => w.blocks && w.due && w.state !== "dropped" && (w.got ?? today) > from(w)), spans = late.map(w => [from(w), w.state === "received" ? w.got ?? today : today] as const).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  let days = 0, end = "";
  for (const [a, b] of spans) { const start = end && a < end ? end : a; if (b > start) { days += gap(start, b, working); end = b; } }
  const base = dayOf(agreed);
  return { days, from: late, date: days && base ? plusDays(base, days, working) : undefined, open: late.some(w => w.state !== "received") };
}
/** What a new date would settle, kept with the offer, so the same days are not asked for twice after a yes. */
export const lostIn = (d: Delay, today: string) => d.from.map(w => ({ id: w.id, to: w.state === "received" ? w.got ?? today : today }));
/** After Undo the items stay as they are now, but a yes that was taken back no longer settles any days. */
export const waitsBack = (now: Wait[], was: Wait[]): Wait[] => now.map(w => ({ ...w, counted: was.find(x => x.id === w.id)?.counted }));
const and = (xs: string[]) => (xs.length > 1 ? xs.slice(0, -1).join(", ") + " and " + xs[xs.length - 1] : xs[0] ?? "");
export function delayMessage(d: Delay, agreed: string, date: string, who: string): string {
  const hi = who === "the client" ? "Hi!" : `Hi ${who}!`;
  return `${hi} The delivery date${agreed ? ` of ${agreed}` : ""} was based on receiving ${and(d.from.map(w => `${w.what.toLowerCase()} by ${longDate(w.due!)}`))}. ${and(d.from.map(w => (w.state === "received" && w.got ? `${w.what} arrived on ${longDate(w.got)}` : `${w.what} ${/s$/.test(w.what) ? "have" : "has"} not arrived yet`)))}. I suggest moving delivery to ${longDate(date)}. Please confirm the new date.`;
}
export const askFor = (w: Wait, who: string) => `${who === "the client" ? "Hi!" : `Hi ${who}!`} To keep to the plan I still need ${w.state === "partial" ? "the rest of " : ""}${w.what.toLowerCase()}${w.due ? `. We planned it for ${longDate(w.due)}` : ""}. When can you send ${/s$/.test(w.what) ? "them" : "it"}?`;
