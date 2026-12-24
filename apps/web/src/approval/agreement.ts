import { assumptionsFrom } from "../brief";
import { fullText, isConflict } from "../details";
import type { Requirement } from "../types";

/** Everything the agreement card shows. The client's page gets exactly this and nothing else: no chat, no score. */
export interface Agreement {
  v: 1; from: string; who: string; project: string;
  confirmed: string[]; provides: string[]; assumed: { label: string; text: string }[]; open: { text: string; note: string }[];
  price: string; date: string;
}
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export function agreementOf(reqs: Requirement[], from: string, who: string, project: string): Agreement {
  const ok = reqs.filter(r => r.status === "Confirmed");
  const val = (k: string, strip: RegExp) => ok.find(r => r.weightKey === k)?.text.replace(strip, "").trim() ?? "";
  const provides = (r: Requirement) => r.weightKey === "content" || r.category === "responsibility";
  const assumed = assumptionsFrom(reqs);
  const conflicts = reqs.filter(isConflict), vague = reqs.filter(r => r.status === "Unclear" && !isConflict(r));
  // Points with no standard assumption still need to be visible to the client.
  const unsaid = reqs.filter(r => r.status === "Missing" && !assumed.some(a => a.id === r.id));
  const clash = (f: (r: Requirement) => boolean) => conflicts.some(f);
  return {
    v: 1, from: from.trim(), who, project,
    confirmed: ok.filter(r => !["budget", "deadline"].includes(r.weightKey ?? "") && !provides(r) && r.category !== "constraint").map(r => cap(fullText(r).replace(/^Project objective:\s*/i, ""))),
    provides: ok.filter(provides).map(r => r.text.replace(/^Client responsibility:\s*/i, "").replace(/^(?:will )?provides?\s+/i, "")),
    assumed: assumed.map(a => ({ label: a.label, text: a.text })),
    open: [...conflicts.map(r => ({ text: r.text, note: r.why })),
      ...vague.map(r => ({ text: r.text.replace(/^Vague wording:\s*/i, "").replace(/^Deadline wording:\s*/i, "Deadline "), note: "Meaning not agreed yet" })),
      ...unsaid.map(r => ({ text: r.text, note: "Not discussed yet" }))],
    price: clash(r => r.weightKey === "budget") ? "" : val("budget", /^Budget:\s*/i),
    date: clash(r => r.weightKey === "deadline" || /dates/i.test(r.text)) ? "" : val("deadline", /^Delivery date:\s*/i),
  };
}
