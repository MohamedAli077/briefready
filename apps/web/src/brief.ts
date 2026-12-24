import { fullText } from "./details";
import type { Question, Requirement } from "./types";
const TBC = "To be confirmed";
const val = (reqs: Requirement[], key: string, strip: RegExp) => {
  const r = reqs.find(x => x.weightKey === key && x.status === "Confirmed");
  return r ? fullText(r).replace(strip, "").trim() : TBC;
};
export function buildBrief(reqs: Requirement[], type: string, approvedAt?: string): string {
  const ok = reqs.filter(r => r.status === "Confirmed");
  const obj = ok.find(r => r.category === "objective")?.text.replace(/^Project objective:\s*/i, "") ?? TBC;
  const feats = ok.filter(r => r.category === "feature" || r.category === "deliverable");
  const open = reqs.filter(r => r.status !== "Confirmed");
  const L = [
    approvedAt ? `STATUS: APPROVED by the client on ${approvedAt}.` : `STATUS: DRAFT. Not approved by the client. Send for sign-off before work starts.`,
    approvedAt ? `PROJECT BRIEF` : `PROJECT BRIEF (draft, pending client clarification)`, `Project type: ${type}`, ``,
    `1. Objective`, obj, ``,
    `2. Confirmed requirements`, ...(feats.length ? feats.map(f => `- ${fullText(f)}`) : ["- " + TBC]), ``,
    `3. Constraints`, `Budget: ${val(reqs, "budget", /^Budget:\s*/i)}`, `Delivery date: ${val(reqs, "deadline", /^Delivery date:\s*/i)}`,
    `Page structure: ${val(reqs, "pages", /^/)}`, `Design direction: ${val(reqs, "design", /^Design(?: direction)?:\s*/i)}`, `Hosting and domain: ${val(reqs, "hosting", /^(?:Hosting and domain|Client responsibility):\s*/i)}`, ``,
    `4. Responsibilities`, `Content and images: ${val(reqs, "content", /^Client responsibility:\s*/i)}`, ``,
    `5. Acceptance criteria`, val(reqs, "acceptance", /^Definition of done:\s*/i), ``,
    `6. Assumptions to state in the quote`, ...(assumptionsFrom(reqs).map(a => `- ${a.label}: ${a.text}`) || []), ``,
    `7. Open items (${open.length})`, ...open.map(r => `- ${r.text} [${r.status}]${r.evidence ? ` – client wrote “${r.evidence}”` : ""}`),
  ];
  return L.join("\n");
}
export const checklistFrom = (reqs: Requirement[]) =>
  reqs.filter(r => r.status === "Confirmed" && ["deliverable", "feature", "objective", "decision"].includes(r.category)).map(r => ({ id: r.id, text: fullText(r).replace(/^Project objective:\s*/i, "Deliver: ") }));
export const questionsText = (qs: Question[]) => qs.map(q => `P${q.priority}. ${q.text}`).join("\n");

const ASSUME: Record<string, string> = {
  budget: "The quote is based on the agreed budget. Any increase needs your approval.",
  deadline: "The delivery date will be agreed after you confirm this scope.",
  pages: "The site has up to 5 pages.",
  content: "You provide all text, logos and images.",
  hosting: "You provide hosting and the domain name.",
  acceptance: "The work is accepted when every confirmed item works as described.",
  gateway: "You choose and own the payment gateway account.",
  fulfilment: "You handle order fulfilment and delivery.",
  accounts: "Customers can check out as guests, with no accounts.",
  platform: "The app is built for Android first.",
  screens: "Only the features listed as confirmed are included.",
  data: "You provide the data and confirm you may use it.",
  metric: "Success is agreed in writing before model training starts.",
  deploy: "The model is delivered as a simple API.",
  concepts: "The price includes 2 concepts and 2 revisions.",
  formats: "Final files are delivered as PNG and SVG.",
  count: "The price covers the number of videos listed as confirmed.",
  length: "Each video is up to 60 seconds.",
  format: "Videos are delivered vertical (9:16) for Reels and Shorts.",
  revisions: "The price includes 2 rounds of changes.",
  music: "Only royalty-free music is used.",
  platforms: "The work covers Instagram only.",
  output: "The price covers 12 posts per month.",
  goal: "No specific number of followers, leads or sales is promised.",
  duration: "The contract runs month to month.",
  adbudget: "Ad spend is paid by you directly to the platform, separate from the fee.",
  approval: "You approve posts within 2 working days, or they go live as scheduled.",
  pieces: "The price covers the number of pieces listed as confirmed.",
  words: "Each piece is up to 1,000 words.",
  topics: "You approve the topic list before writing starts.",
  tone: "The tone is friendly and professional.",
  publishing: "You publish the content yourself.",
  auth: "Users sign in with phone OTP.",
  notifications: "No push notifications are included.",
};
export interface Assumption { id: string; label: string; text: string }
export const assumptionsFrom = (reqs: Requirement[]): Assumption[] =>
  reqs.filter(r => r.status === "Missing" && r.weightKey && ASSUME[r.weightKey]).map(r => ({ id: r.id, label: r.text, text: ASSUME[r.weightKey!] }));

export function signoffText(reqs: Requirement[], assumptions: Assumption[]): string {
  const ok = reqs.filter(r => r.status === "Confirmed");
  const unclear = reqs.filter(r => r.status === "Unclear");
  const L = ["Hi! Here is the scope I understood from your message:", ...ok.map(r => `✓ ${fullText(r)}`), ""];
  if (assumptions.length) L.push("Unless you tell me otherwise, I will assume:", ...assumptions.map(a => `• ${a.text}`), "");
  if (unclear.length) L.push("Still to confirm with you:", ...unclear.map(r => `? ${r.text}`), "");
  L.push("Reply YES to confirm this scope, or send corrections. I will start work after your YES.");
  return L.join("\n");
}
