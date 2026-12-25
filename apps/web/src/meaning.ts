import type { Verdict } from "./api";
import { linkAnswers } from "./asks/reply";
import type { Requirement } from "./types";

/** One claim about one quote. The same pair always means the same thing, so it is checked only once. */
export const claimKey = (r: Requirement) => `${r.start}|${r.evidence}|${r.text}`;
/** The clear points worth a second look. What the user decided, and what the client answered through a link, needs none. */
export function toCheck(reqs: Requirement[], text: string, done: { has: (k: string) => boolean }): Requirement[] {
  const { blocks } = linkAnswers(text);
  return reqs.filter(r => r.status === "Confirmed" && r.manual === undefined && r.category !== "objective" && !!r.evidence && r.start !== undefined && text.slice(r.start, r.end) === r.evidence
    && !blocks.some(b => r.start! >= b.start && r.start! < b.end) && !done.has(claimKey(r))).slice(0, 60);
}
/** Moves points that failed the check from clear to "ask the client". It never makes anything clear. */
export const afterCheck = (reqs: Requirement[], seen: { get: (k: string) => Verdict | undefined }): Requirement[] => reqs.map(r => {
  const v = r.status === "Confirmed" && r.manual === undefined ? seen.get(claimKey(r)) : undefined;
  return v && v.says !== "yes" ? { ...r, status: "Unclear" as const, doubt: true, why: v.reason || "The quote may not mean this. Ask the client." } : r;
});
