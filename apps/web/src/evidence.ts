/**
 * EvidenceGuard (client-side layers). Re-runs on every render, so edits made by the user are
 * checked too. Layer 1: the quote exists at the recorded position in the client text.
 * Layer 2: facts in the claim (numbers) appear in the quote, negation is respected, and a
 * Confirmed item does not rest on vague wording. A semantic LLM check is a later layer.
 */
import { pageNames, toNumber } from "./details";
import { western } from "./lang";
import { nativeNumbers } from "./native";
import type { Requirement } from "./types";

export interface Check { quote: boolean; support: "ok" | "warn" | "fail" | "n/a"; notes: string[] }

const nums = (s: string) => (western(s).match(/\d[\d,]*(?:\.\d+)?k?/gi) ?? []).map(x => x.replace(/,/g, "").toLowerCase());

export function checkEvidence(r: Requirement, text: string): Check {
  if (r.source === "user_added") return { quote: false, support: "n/a", notes: ["Added by you, so there is no client quote to check."] };
  if (r.status === "Missing") return r.evidence
    ? { quote: false, support: "warn", notes: ["A Missing item should not cite a quote."] }
    : { quote: false, support: "n/a", notes: [] };
  const notes: string[] = [];
  const ev = r.evidence ?? "";
  const quote = !!ev && r.start !== undefined && r.end !== undefined && text.slice(r.start, r.end) === ev;
  if (!ev) return { quote: false, support: "fail", notes: ["No supporting quote."] };
  if (!quote) return { quote: false, support: "fail", notes: ["The quote does not appear in the client’s message at the recorded position."] };
  let level: Check["support"] = "ok";
  const have = new Set([...nums(ev), ...nativeNumbers(ev), ...(ev.match(/[a-z]+/gi) ?? []).map(toNumber).filter(n => n !== undefined).map(String), ...(r.weightKey === "pages" ? [String(pageNames(ev).length)] : [])]);
  for (const n of nums(r.text.replace(/^R\d+/, ""))) if (!have.has(n)) { notes.push(`“${n}” is not in the quote.`); level = "fail"; }
  if (!r.text.includes(ev) && /\b(?:don'?t|do not|no need|without|not|no)\b/i.test(ev) && !/exclud|\bno\b|\bnot\b|without/i.test(r.text)) { notes.push("The quote is negated, but the item reads as a requirement."); level = "fail"; }
  const vague = ev.match(/\b(asap|around|approximately|modern|affordable|quickly)\b/i);
  if (r.status === "Confirmed" && r.category !== "objective" && vague && level !== "fail") { notes.push(`The quote contains vague wording (“${vague[1]}”). Consider marking it Unclear.`); level = "warn"; }
  return { quote, support: level, notes };
}

export function summarize(checks: Check[]) {
  const cited = checks.filter(c => c.support !== "n/a");
  return { total: cited.length, ok: cited.filter(c => c.support === "ok").length, warn: cited.filter(c => c.support === "warn").length, fail: cited.filter(c => c.support === "fail").length };
}
