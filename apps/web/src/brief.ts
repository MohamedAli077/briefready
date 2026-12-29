import { agreementOf, costText, isExcluded, isLater, payText, type Agreement } from "./approval/agreement";
import { assumptionsFrom, type Assumption, type Edits } from "./assume";
import { METHOD, type Deal, type Method } from "./deal/book";
import { fullText, isBudget, isDayAgain, thing } from "./details";
import { turned } from "./lang";
import type { Question, Requirement } from "./types";
export { assumptionsFrom, type Assumption };
const TBC = "To be confirmed";
const val = (reqs: Requirement[], key: string, strip: RegExp) => {
  const r = reqs.find(x => x.weightKey === key && x.status === "Confirmed");
  return r ? fullText(r).replace(strip, "").trim() : TBC;
};
export interface BriefMore { deal?: Deal; edits?: Edits; /** What the client approved. When it is there, it decides what the brief says. */ agreement?: Agreement; n?: number; by?: string; method?: Method }
/** The full brief: also the PDF and the download. It is made from the same agreement the client reads. */
export function buildBrief(reqs: Requirement[], type: string, approvedAt?: string, more: BriefMore = {}): string {
  const ok = reqs.filter(r => r.status === "Confirmed"), a = more.agreement ?? agreementOf(reqs, "", "", "", more.deal, more.edits);
  const obj = ok.find(r => r.category === "objective")?.text.replace(/^Project objective:\s*/i, "") ?? TBC;
  const feats = ok.filter(r => (r.category === "feature" || r.category === "deliverable") && !isExcluded(r) && !isLater(r) && !isBudget(r, reqs) && !isDayAgain(r, reqs));
  // What is already listed as an assumption is not listed again as open.
  const guessed = new Set(a.assumed.map(x => x.label.toLowerCase()));
  const open = reqs.filter(r => r.status !== "Confirmed" && !isLater(r) && !(r.status === "Missing" && guessed.has(r.text.toLowerCase()))), list = (xs: string[]) => xs.map(x => "- " + x);
  const extra = (title: string, xs: string[]) => (xs.length ? [title, ...list(xs), ``] : []);
  const said = new Set([...feats.map(f => fullText(f)), ...["pages", "design", "hosting", "content", "acceptance"].map(k => ok.find(r => r.weightKey === k)).filter(Boolean).map(r => fullText(r!))]);
  // Anything the agreement confirms that has no place of its own above. Nothing agreed may be missing here.
  const others = ok.filter(r => r.category !== "objective" && !["budget", "deadline"].includes(r.weightKey ?? "") && !isBudget(r, reqs) && !isDayAgain(r, reqs) && !isExcluded(r) && !isLater(r) && r.category !== "constraint" && !said.has(fullText(r)));
  const L = [
    approvedAt ? `STATUS: APPROVED by the client on ${approvedAt}.${more.n ? ` Version ${more.n}.` : ""}${more.method ? ` ${METHOD[more.method]}${more.by ? ", name given: " + more.by : ""}.` : ""}` : `STATUS: DRAFT. Not approved by the client. Send for sign-off before work starts.`,
    approvedAt ? `PROJECT BRIEF` : `PROJECT BRIEF (draft, pending client clarification)`, ...(approvedAt && a.rebuilt ? [] : [`Project type: ${a.kind ?? type}`]), ``,
    `1. Objective`, obj, ``,
    `2. Confirmed requirements`, ...(feats.length ? feats.map(f => `- ${fullText(f)}`) : ["- " + TBC]), ...others.filter(r => r.category === "decision" || r.category === "design" || r.category === "date").map(r => `- ${fullText(r)}`), ``,
    ...extra(`Not included`, a.excluded ?? []), ...extra(`Later, not in this price`, a.later ?? []),
    `3. Price and limits`, `Price: ${a.price || TBC}`, ...(a.added ?? []).map(x => `- Approved change: ${x.title}, ${x.amount}`), ...(a.total ? [`Total: ${a.total}`] : []), `Client’s budget: ${a.budget || "Not stated"}`, `Delivery date: ${a.date || TBC}`,
    ...(a.limits ?? []), `Page structure: ${val(reqs, "pages", /^/)}`, `Design direction: ${val(reqs, "design", /^Design(?: direction)?:\s*/i)}`, `Hosting and domain: ${val(reqs, "hosting", /^(?:Hosting and domain|Client responsibility):\s*/i)}`, ``,
    ...extra(`Payments`, (a.pays ?? []).map(payText)), ...extra(`Other costs, separate from the price unless it says included`, (a.costs ?? []).map(costText)), ...extra(`Terms`, a.terms ?? []),
    `4. Responsibilities`, `Content and images: ${val(reqs, "content", /^(?:Client responsibility|Content):\s*/i)}`, ...others.filter(r => r.category === "responsibility").map(r => `- ${fullText(r)}`), ``,
    `5. Acceptance criteria`, val(reqs, "acceptance", /^Definition of done:\s*/i), ``,
    `6. Assumptions, not said by the client`, ...a.assumed.map(x => `- ${x.label}: ${x.text}`), ``,
    `7. Open items (${open.length})`, ...open.map(r => `- ${r.text} [${r.status}]${r.evidence ? ` – client wrote “${r.evidence}”` : ""}`),
  ];
  return L.join("\n");
}
/** What the freelancer hands over. How work is judged, who approves it, who fills in the products, a goal nobody can promise, and what the client does ("I will handle it"), are not things to deliver. */
const NOT_WORK = /: “(?:I|we)(?:’ll|'ll| will| shall| can| approve)\b/i;
export const checklistFrom = (reqs: Requirement[]) =>
  reqs.filter(r => r.status === "Confirmed" && ["deliverable", "feature", "objective", "decision"].includes(r.category) && !isExcluded(r) && !isLater(r) && !isBudget(r, reqs) && !isDayAgain(r, reqs) && !["deadline", "acceptance", "approval", "products", "goal"].includes(r.weightKey ?? "") && !NOT_WORK.test(r.text)).map(r => ({ id: r.id, text: fullText(r).replace(/^Project objective:\s*/i, "Deliver: ") }));
export const questionsText = (qs: Question[]) => qs.map(q => `P${q.priority}. ${q.text}`).join("\n");

/** What is easy to forget while working through the list: limits, things left out, and things for later. */
export const reminders = (a: Agreement): string[] => [...(a.limits ?? []), ...(a.excluded ?? []).map(x => `Not included: ${x}`), ...(a.later ?? []).map(x => `Later, not now: ${x}`), ...(a.terms ?? [])];

/** The same agreement as a message, for clients who would rather answer in the chat. */
export function signoffText(a: Agreement): string {
  const part = (title: string, xs: string[], sign: string) => (xs.length ? [title, ...xs.map(x => `${sign} ${x}`), ""] : []);
  const L = [a.who && a.who !== "the client" ? `Hi ${a.who}! Here is the plan for ${a.project || "the project"}. Please check it:` : `Hi! Here is the plan for ${a.project || "the project"}. Please check it:`,
    ...a.confirmed.map(x => `✓ ${turned(x, "I")}`), ...(a.limits ?? []).map(x => `✓ ${x}`), ...a.provides.map(x => `✓ You provide: ${thing(x)}`), "",
    ...(a.price ? [`Price: ${a.price}${a.total ? `, ${a.total} in total` : ""}`] : ["Price: to be agreed"]), ...(a.date ? [`Ready by: ${a.date}`] : ["Delivery date: to be agreed"]), "",
    ...part("Payments:", (a.pays ?? []).map(payText), "•"), ...part("Other costs:", (a.costs ?? []).map(costText), "•"), ...part("Also:", a.terms ?? [], "•"),
    ...part("Not included:", a.excluded ?? [], "✗"), ...part("For later, not in this price:", a.later ?? [], "•"),
    ...part("Unless you tell me otherwise, I will assume:", a.assumed.map(x => x.text), "•"), ...part("Still to confirm with you:", a.open.map(x => x.text + (/^Suggestion/.test(x.note) ? ` (${x.note.replace(/^Suggestion, please confirm: /, "my suggestion: ")})` : "")), "?")];
  L.push("Reply YES to confirm, or send corrections. I will start work after your YES.");
  return L.join("\n");
}
