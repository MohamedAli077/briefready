import type { Requirement } from "./types";
import { askAbout } from "./watchouts";

/** A plain question for an open point that has no standard question (vague words, conflicts, deadlines). */
export function askFor(r: Requirement): string {
  const short = r.text.match(/^Short answer: “([^”]*)” to “([^]*)”$/);
  if (short) return `You replied “${short[1]}” to “${short[2]}”. What exactly did you mean?`;
  const settle = askAbout(r.text); if (settle) return settle;
  const sides = /^Conflicting wishes:/.test(r.text) && r.why.match(/^(.+?) wrote “([^]*?)”, and (.+?) wrote “([^]*?)”\. Ask who/);
  if (sides) return `${sides[1]} wrote “${sides[2]}”, and ${sides[3]} wrote “${sides[4]}”. Which one should I follow?`;
  const only = r.text.match(/^Only if: ([^]+)$/)?.[1];
  if (only && r.evidence) return `You wrote “${r.evidence.replace(/\s+/g, " ").trim().slice(0, 160)}”. Should I plan for this: ${only}?`;
  if (/^Approval still pending/.test(r.text)) return `You wrote “${(r.evidence ?? "").replace(/\s+/g, " ").trim().slice(0, 160)}”. Who has to approve this, and by when can I have the yes?`;
  const waits = r.text.match(/^Not decided yet: “([^]+)”$/)?.[1]; if (waits) return `You wrote “${waits}”. What have you decided?`;
  if (/^Paid already: /.test(r.text) && r.evidence) return `You wrote “${r.evidence.trim()}”. Is that in rupees or in thousands?`;
  if (r.doubt && r.evidence) return `You wrote “${r.evidence.replace(/\s+/g, " ").trim().slice(0, 160)}”. Should I plan for this: ${r.text}?`;
  const dates = r.why.match(/^The message gives (.+)\. Ask which/)?.[1];
  if (dates) return `You gave two dates: ${dates}. Which one is the delivery date?`;
  const account = r.text.match(/^Possible conflict: no accounts, but “(.+?)”/)?.[1];
  if (account) return `You said no customer accounts, but “${account}” usually needs them. Should customers be able to sign in?`;
  if (/^Possible conflict: no backend/.test(r.text)) return "You asked for a site with no backend, but also for accounts or payments, which need one. Is a small ready-made service for that okay?";
  const hour = r.text.match(/^Delivery time: ([^]+)$/)?.[1];
  if (hour) return /after this hour/.test(r.why) ? `You first said ${hour}, and then gave a new date. Does the hour still count?` : `You wrote “${hour}”. In which city or time zone is that?`;
  const amounts = r.why.match(/\(([^)]+ vs [^)]+)\)/);
  if (amounts) return `Which amount should I plan for: ${[...new Set(amounts[1].split(/\s+vs\s+/))].join(" or ")}?`;
  const vague = r.text.match(/^Vague wording:\s*[“"](.+?)[”"]/i);
  if (vague) return `When you say “${vague[1]}”, what do you mean exactly? An example or a reference would help.`;
  const dl = r.text.match(/^Deadline wording:\s*[“"](.+?)[”"]/i);
  const likely = r.text.match(/\(likely (.+)\)$/)?.[1], two = r.why.match(/^This can be (.+) or (.+)\. Ask/);
  if (dl && likely) return `You mentioned “${dl[1]}”, which could be ${likely}. What exact date do you need it by?`;
  if (dl && two) return `You mentioned “${dl[1]}”. Is that ${two[1]} or ${two[2]}?`;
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
    out.push({ start, end, label: full.startsWith("Answers through the link from ", start) ? "Answered through the link" : "Client reply", reply: true }); pos = end;
  }
  return out;
}
