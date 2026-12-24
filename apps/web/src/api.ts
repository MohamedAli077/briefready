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
  if (!API_URL) return null;
  try {
    const r = await fetch(API_URL + "/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, original_length: originalLength, project_type: type }), signal: AbortSignal.timeout(95000) });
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
