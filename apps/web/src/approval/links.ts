import { API_URL } from "../api";
import { apart } from "../apart";
import { isDemoLink } from "../demolinks";
import { call } from "../cloud";
import type { Lang } from "../lang";
import type { Requirement } from "../types";
import type { Agreement } from "./agreement";

import type { Deal } from "../deal/book";
import type { HandPayload } from "../deal/handin";

export type AnswerStatus = "pending" | "yes" | "change" | "no" | "partial" | "withdrawn";
/** A point a client agreed to on its own. See parts.ts. */
export type Part = string;
/** Kept with the project. "reqs" is what the client was shown, so that is what gets approved. */
export interface ApprovalLink { token: string; key: string; at: number; reqs: Requirement[]; lang?: Lang; status: AnswerStatus; name?: string; note?: string; parts?: Part[];
  /** The server does not know this link any more. */
  gone?: boolean;
  /** Exactly what the client's page showed, the terms behind it, and the version that was in force when it was made. */
  shown?: Agreement; deal?: Deal; base?: string | null }
export interface Answer { payload: Agreement | null; status: AnswerStatus; name: string | null; note: string | null; answered_at: string | null; parts?: Part[] | null }

export const OFF = "off";
type Fail = { error: string };
/** The server's answer, or what went wrong in words. */
const ask = async <T,>(method: string, path: string, body?: unknown, extra: Record<string, string> = {}): Promise<T | Fail> => {
  if (!API_URL && !apart() && !isDemoLink(path.slice(1).split("/")[0])) return { error: OFF };
  const r = await call<T>(method, "/approvals" + path, body, extra);
  return r.ok ? r.data : { error: r.error };
};
export const failed = (x: unknown): x is Fail => !!x && typeof (x as Fail).error === "string";
/** The old link stops working in the same moment. When the client has just answered it, no new link is made.
    Links with the same group are offers for the same version. The server lets only one of them get a yes. */
export const createLink = (payload: Agreement | HandPayload, old?: { token: string; key: string }, group = ""): Promise<{ token: string; key: string } | Fail> => ask<{ token: string; key: string }>("POST", "", payload, { ...(old ? { "X-Replaces": old.token, "X-Link-Key": old.key } : {}), ...(group ? { "X-Group": group } : {}) });
/** Null when the link does not exist. Only the key of the link opens who answered and what they wrote. */
export async function readLink(token: string, key = ""): Promise<Answer | null | Fail> {
  if (!API_URL && !isDemoLink(token)) return { error: OFF };
  const r = await call<Answer>("GET", "/approvals/" + token, undefined, key ? { "X-Link-Key": key } : {});
  return r.ok ? r.data : r.status === 404 ? null : { error: r.error };
}
export const answerLink = (token: string, status: "yes" | "change" | "no" | "partial", name: string, note = "", parts: Part[] = []) => ask<Answer>("POST", `/${token}/answer`, { status, name, note, parts });

/** Set VITE_PUBLIC_URL when the app is opened from another address than the one clients should use. */
export const linkUrl = (token: string) => (/* a demo link lives in this browser, at this address */ isDemoLink(token) ? location.origin : (import.meta.env.VITE_PUBLIC_URL as string | undefined)?.replace(/\/$/, "") ?? location.origin) + "/#a/" + token;
/** The client's own name and note, for as long as this tab is open. A reload shows them again, another phone with the same link does not. */
export const keepOwn = (token: string, a: Answer) => { try { sessionStorage.setItem("own:" + token, JSON.stringify({ name: a.name, note: a.note })); } catch { /* private window: the page works without it */ } };
export const withOwn = (token: string, a: Answer): Answer => { try { const own = a.status === "pending" || a.status === "withdrawn" ? null : JSON.parse(sessionStorage.getItem("own:" + token) ?? "null"); return own ? { ...a, name: a.name ?? own.name, note: a.note ?? own.note } : a; } catch { return a; } };
export const clientToken = (hash: string) => hash.match(/^#a\/([0-9a-f]{32})$/)?.[1] ?? null;
export const isLocal = () => !import.meta.env.VITE_PUBLIC_URL && /^(localhost|127\.|\[::1\])/.test(location.hostname);
export const when = (iso: string | null) => new Date(iso ?? Date.now()).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" });
