import { apart } from "./apart";
import { veil } from "./privacy";
import type { Requirement } from "./types";

const SET = (import.meta.env.VITE_API_URL as string | undefined) ?? "";
/** "same" means the API is served from the same address as this page, as it is online. */
export const API_URL: string = SET === "same" ? location.origin : SET;

interface RemoteItem { validation?: string; notes?: string[]; category: string; text: string; status: Requirement["status"]; quote?: string | null; why: string; key?: string | null; start?: number | null; end?: number | null }

/** Wakes a sleeping free-tier server early, so it is ready by the time the user submits. */
export function warmUp(): void {
  if (API_URL) fetch(API_URL + "/health", { signal: AbortSignal.timeout(60000) }).catch(() => undefined);
}

/** Calls the BriefReady API. Returns null on any failure so the caller can fall back to the local rules. */
export type RemoteResult = { reqs: Requirement[]; injection: boolean; redactions: number; provider: string } | { error: string };
export async function analyzeRemote(text: string, originalLength: number, type?: string): Promise<RemoteResult | null> {
  if (!API_URL || apart()) return null;
  try {
    const r = await fetch(API_URL + "/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: veil(text), original_length: originalLength, project_type: type }), signal: AbortSignal.timeout(95000) });
    if (!r.ok) { let d = ""; try { d = (await r.json()).detail ?? ""; } catch { /* not JSON */ } return { error: r.status === 429 ? "Too many requests. Wait a minute." : d || `Server error ${r.status}` }; }
    const d = await r.json() as { items: RemoteItem[]; injection: boolean; redactions: number; provider: string };
    if (d.provider === "mock") return { error: "No Gemini key on the server." };
    const reqs: Requirement[] = d.items.map((i, n) => ({
      id: "R" + String(n + 1).padStart(2, "0"), category: i.category as Requirement["category"], text: i.text, status: i.status,
      evidence: i.quote ?? undefined, start: i.start ?? undefined, end: i.end ?? undefined,
      // When the server lowered the status, the model's own reason no longer applies: show the real one.
      why: i.validation === "downgraded" && i.notes?.length ? i.notes.join(" ") : i.why,
      source: (i.start ?? 0) >= originalLength ? "client_clarification" : "original_request", weightKey: i.key ?? undefined,
    }));
    return { reqs, injection: d.injection, redactions: d.redactions, provider: d.provider };
  } catch (e) { return { error: (e as Error)?.name === "TimeoutError" ? "The AI took too long to answer." : "The AI server is not running or cannot be reached." }; }
}

export interface Verdict { id: string; says: "yes" | "partly" | "no"; reason: string; /** False: the words are true, but they settle another matter, such as ad money that stood as the budget. */ fits?: boolean }
/** The second look at the clear points. Null when it could not run: the points then stay as they were. */
export async function checkMeaning(text: string, points: { id: string; text: string; quote: string; start: number; key?: string }[]): Promise<Verdict[] | null> {
  if (!API_URL || apart() || !points.length) return null;
  try {
    const r = await fetch(API_URL + "/meaning", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: veil(text), points: points.map(p => ({ ...p, quote: veil(p.quote) })) }), signal: AbortSignal.timeout(60000) });
    return r.ok ? ((await r.json()) as { checks: Verdict[] }).checks : null;
  } catch { return null; }
}
