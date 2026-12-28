import type { Requirement } from "./types";

/**
 * Suggested assumptions for decisions nobody has settled.
 * "firm" ones cost somebody money or commit them to something, so the client has to confirm them in words of their own:
 * until then they are listed as open, never as agreed.
 */
export interface Assumption { id: string; key: string; label: string; text: string; firm: boolean; mine: boolean }
const LOW: Record<string, string> = {
  deadline: "The delivery date will be agreed after you confirm this scope.",
  content: "You provide all text, logos and images.",
  hosting: "You provide hosting and the domain name.",
  acceptance: "The work is accepted when every confirmed item works as described.",
  gateway: "You choose and own the payment gateway account.",
  fulfilment: "You handle order fulfilment and delivery.",
  accounts: "Customers can check out as guests, with no accounts.",
  screens: "Only the features listed as confirmed are included.",
  data: "You provide the data and confirm you may use it.",
  metric: "Success is agreed in writing before model training starts.",
  deploy: "The model is delivered as a simple API.",
  formats: "Final files are delivered as PNG and SVG.",
  format: "Videos are delivered vertical (9:16) for Reels and Shorts.",
  music: "Only royalty-free music is used.",
  goal: "No specific number of followers, leads or sales is promised.",
  adbudget: "Ad spend is paid by you directly to the platform, separate from the fee.",
  count: "The price covers the number of videos listed as confirmed.",
  pieces: "The price covers the number of pieces listed as confirmed.",
  topics: "You approve the topic list before writing starts.",
  tone: "The tone is friendly and professional.",
  publishing: "You publish the content yourself.",
  notifications: "No push notifications are included.",
  approval: "Nothing is published before you approve it.",
};
const FIRM: Record<string, string> = {
  pages: "The site has up to 5 pages.",
  platform: "The app is built for Android first.",
  concepts: "The price includes 2 concepts and 2 revisions.",
  length: "Each video is up to 60 seconds.",
  revisions: "The price includes 2 rounds of changes.",
  platforms: "The work covers Instagram only.",
  output: "The price covers 12 posts per month.",
  duration: "The contract runs month to month.",
  words: "Each piece is up to 1,000 words.",
  auth: "Users sign in with phone OTP.",
};
export type Edits = Record<string, { text?: string; off?: boolean; ok?: boolean }>;
/** The freelancer can reword, remove or stand behind each one ("ok" makes a firm one part of the offer). */
export const assumptionsFrom = (reqs: Requirement[], edits: Edits = {}): Assumption[] =>
  // "Budget 24k with hosting included": then "you provide hosting" would say the opposite. Who runs it stays an open point.
  reqs.filter(r => r.status === "Missing" && r.weightKey && !(r.weightKey === "hosting" && !edits.hosting?.text && reqs.some(x => x.status === "Confirmed" && /^Included in the price: .*(?:hosting|domain)/.test(x.text))) && !edits[r.weightKey]?.off && (edits[r.weightKey]?.text || LOW[r.weightKey] || FIRM[r.weightKey]))
    .map(r => { const k = r.weightKey!, e = edits[k]; return { id: r.id, key: k, label: r.text, text: e?.text || LOW[k] || FIRM[k], firm: !!FIRM[k] && !e?.ok && !e?.text, mine: !!e?.text || !!e?.ok }; });
