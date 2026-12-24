import type { Requirement } from "./types";

/** A plain question for an open point that has no standard question (vague words, conflicts, deadlines). */
export function askFor(r: Requirement): string {
  const amounts = r.why.match(/\(([^)]+ vs [^)]+)\)/);
  if (amounts) return `Which amount should I plan for: ${[...new Set(amounts[1].split(/\s+vs\s+/))].join(" or ")}?`;
  const vague = r.text.match(/^Vague wording:\s*[“"](.+?)[”"]/i);
  if (vague) return `When you say “${vague[1]}”, what do you mean exactly? An example or a reference would help.`;
  const dl = r.text.match(/^Deadline wording:\s*[“"](.+?)[”"]/i);
  if (dl) return `You mentioned “${dl[1]}”. What exact date do you need it by?`;
  if (/page count|pages/i.test(r.text)) return "Which pages should it have, and how many exactly?";
  if (r.status === "Missing") return `Could you tell me about this: ${r.text.toLowerCase()}?`;
  return `Could you clarify: ${r.text.replace(/:.*$/, "").toLowerCase()}?`;
}

/** Splits text into the client's messages: WhatsApp spans, blank-line paragraphs, and appended replies. */
export interface Segment { start: number; end: number; label?: string; reply?: boolean }
export function segments(full: string, originalLength: number, sep: string, chatSpans?: { start: number; end: number; msg: { date: string; time: string } }[]): Segment[] {
  const out: Segment[] = [];
  if (chatSpans?.length) chatSpans.forEach(s => out.push({ start: s.start, end: s.end, label: `${s.msg.date} · ${s.msg.time}` }));
  else {
    const orig = full.slice(0, originalLength);
    const re = /[^\n]+(?:\n(?!\n)[^\n]+)*/g; let m: RegExpExecArray | null;
    while ((m = re.exec(orig))) out.push({ start: m.index, end: m.index + m[0].length });
  }
  let pos = originalLength;
  while (true) {
    const i = full.indexOf(sep, pos); if (i < 0) break;
    const start = i + sep.length; const next = full.indexOf(sep, start); const end = next < 0 ? full.length : next;
    out.push({ start, end, label: "Client reply", reply: true }); pos = end;
  }
  return out;
}
