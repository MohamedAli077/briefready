import { API_URL } from "../api";
import { call } from "../cloud";
import type { Requirement } from "../types";
import type { Agreement } from "./agreement";

export type AnswerStatus = "pending" | "yes" | "change" | "withdrawn";
/** Kept with the project. "reqs" is what the client was shown, so that is what gets approved. */
export interface ApprovalLink { token: string; key: string; at: number; reqs: Requirement[]; status: AnswerStatus; name?: string; note?: string }
export interface Answer { payload: Agreement | null; status: AnswerStatus; name: string | null; note: string | null; answered_at: string | null }

export const OFF = "off";
type Fail = { error: string };
/** The server's answer, or what went wrong in words. */
const ask = async <T,>(method: string, path: string, body?: unknown): Promise<T | Fail> => {
  if (!API_URL) return { error: OFF };
  const r = await call<T>(method, "/approvals" + path, body);
  return r.ok ? r.data : { error: r.error };
};
export const failed = (x: unknown): x is Fail => !!x && typeof (x as Fail).error === "string";
export const createLink = (payload: Agreement) => ask<{ token: string; key: string }>("POST", "", payload);
/** Null when the link does not exist. */
export async function readLink(token: string): Promise<Answer | null | Fail> {
  if (!API_URL) return { error: OFF };
  const r = await call<Answer>("GET", "/approvals/" + token);
  return r.ok ? r.data : r.status === 404 ? null : { error: r.error };
}
export const answerLink = (token: string, status: "yes" | "change", name: string, note = "") => ask<Answer>("POST", `/${token}/answer`, { status, name, note });
export const withdrawLink = (token: string, key: string) => ask<{ ok: boolean }>("POST", `/${token}/withdraw`, { key });

/** Set VITE_PUBLIC_URL when the app is opened from another address than the one clients should use. */
export const linkUrl = (token: string) => ((import.meta.env.VITE_PUBLIC_URL as string | undefined)?.replace(/\/$/, "") ?? location.origin) + "/#a/" + token;
export const clientToken = (hash: string) => hash.match(/^#a\/([0-9a-f]{32})$/)?.[1] ?? null;
export const isLocal = () => !import.meta.env.VITE_PUBLIC_URL && /^(localhost|127\.|\[::1\])/.test(location.hostname);
export const when = (iso: string | null) => new Date(iso ?? Date.now()).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
