import { veilAll } from "../privacy";
import { API_URL } from "../api";
import { apart } from "../apart";
import { isDemoLink } from "../demolinks";
import { call, type Reply } from "../cloud";
import type { Lang } from "../lang";
import type { Asked, Given } from "./reply";

/** Kept with the project. "asked" is what the client was shown, so that is what the answers belong to. */
export interface AskLink { token: string; key: string; at: number; lang: Lang; asked: Asked[]; status: "pending" | "done" | "withdrawn"; name?: string; given?: Given[]; reply?: string; /** The server does not know this link any more. */ gone?: boolean }
export interface AskPayload { sender: string; project: string; lang: Lang; questions: Asked[]; own: string[] }
export interface AskState { payload: AskPayload | null; status: "pending" | "done" | "withdrawn"; name?: string; lang?: Lang; answers?: Given[] }
/** The last answer, when "anything else" was filled in. It has no question. */
export const EXTRA = "extra";

export const createAsk = async (p: AskPayload): Promise<Reply<{ token: string; key: string }>> => call<{ token: string; key: string }>("POST", "/asks", { ...p, questions: veilAll(p.questions), own: veilAll(p.own) });
export const readAsk = (token: string, key?: string) => call<AskState>("GET", "/asks/" + token, undefined, key ? { "X-Link-Key": key } : undefined);
export const answerAsk = (token: string, body: { name: string; lang: Lang; answers: Given[] }) => call<{ ok: boolean }>("POST", `/asks/${token}/answer`, body);
/** The sender's own lines in another language, checked by the server. Empty when that did not work. */
export async function translated(kind: "asks" | "approvals", token: string, lang: Lang): Promise<Record<string, string> | null> {
  const r: Reply<{ texts: Record<string, string> }> = await call("GET", `/${kind}/${token}/in/${lang}`);
  return r.ok ? r.data.texts ?? {} : null;
}
const base = () => (import.meta.env.VITE_PUBLIC_URL as string | undefined)?.replace(/\/$/, "") ?? location.origin;
export const askUrl = (token: string) => (isDemoLink(token) ? location.origin : base()) + "/#q/" + token;
export const askToken = (hash: string) => hash.match(/^#q\/([0-9a-f]{32})$/)?.[1] ?? null;
export const online = () => !!API_URL || apart();
/** What went wrong, in one of the lines that exist in every language. */
export const problem = (status: number) => (status === 0 ? "Check your internet and try again." : status === 429 ? "Too many tries. Wait a minute." : "That did not work. Try again.");
