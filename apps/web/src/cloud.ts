import { API_URL } from "./api";
import { demoCall } from "./demolinks";
import type { Project } from "./store";

/** Accounts and saved projects, kept in BriefReady's own database (services/api/app/db.py). */
export interface Session { token: string; user: Person }
export interface Person { id: string; email: string; /** The address was confirmed with a code. */ verified?: boolean }
const KEY = "briefready.session.v1";
export const NO_SERVER = "Can’t reach the BriefReady server. Check that it is running and try again.";

const stored = (): Session | null => { try { const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Session | null; return s?.token && s.user?.id ? s : null; } catch { return null; } };
let listener: (s: Session | null) => void = () => undefined;
const change = (s: Session | null) => { try { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY); } catch { /* private mode: signed in until the page closes */ } current = s; listener(s); };
let current = stored();
export const signedIn = () => current;

/** Tells the app who is signed in, now and whenever it changes, in this tab or another one. */
export function onSession(f: (s: Session | null) => void): () => void {
  listener = f; if (current) f(current);
  const other = (e: StorageEvent) => { if (e.key !== KEY) return; const s = stored(); if (s?.token !== current?.token) { current = s; f(s); } };
  window.addEventListener("storage", other);
  return () => { listener = () => undefined; window.removeEventListener("storage", other); };
}

export type Reply<T> = { ok: true; data: T } | { ok: false; status: number; error: string; body?: unknown };
/** One call to the server. Status 0 means it could not be reached. */
export async function call<T>(method: string, path: string, body?: unknown, extra: Record<string, string> = {}): Promise<Reply<T>> {
  const demo = demoCall<T>(method, path, body, extra); if (demo) return demo;
  if (!API_URL) return { ok: false, status: 0, error: NO_SERVER };
  const token = current?.token;
  try {
    const r = await fetch(API_URL + path, { method, signal: AbortSignal.timeout(60000), body: body === undefined ? undefined : JSON.stringify(body),
      headers: { ...(body === undefined ? {} : { "Content-Type": "application/json" }), ...(token ? { Authorization: "Bearer " + token } : {}), ...extra } });
    const d = await r.json().catch(() => null);
    if (r.ok) return { ok: true, data: d as T };
    // The sign-in has expired: go back to signed out. Unsent changes stay on this device.
    if (r.status === 401 && token && token === current?.token && !path.startsWith("/auth/sign")) change(null);
    return { ok: false, status: r.status, error: typeof d?.detail === "string" ? d.detail : "That did not work. Try again.", body: d };
  } catch { return { ok: false, status: 0, error: NO_SERVER }; }
}

/** Both return "" when signed in, or a message to show. */
const enter = async (path: string, email: string, password: string) => { const r = await call<Session>("POST", path, { email, password }); if (!r.ok) return r.error; change(r.data); return ""; };
export const signIn = (email: string, password: string) => enter("/auth/signin", email, password);
export const signUp = (email: string, password: string) => enter("/auth/signup", email, password);
export async function signOut(): Promise<void> { await call("POST", "/auth/signout"); change(null); }
/** Codes by email: a new account, a forgotten password, a new address. Each returns "" when it worked, or a message to show. */
const said = async (path: string, body: unknown) => { const r = await call("POST", path, body); return r.ok ? "" : r.error; };
const person = async (path: string, body: unknown) => { const at = current?.token, r = await call<Person>("POST", path, body); if (!r.ok) return r.error; if (current && current.token === at) change({ ...current, user: r.data }); return ""; };
export const sendReset = (email: string) => said("/auth/forgot", { email });
export async function resetPassword(email: string, code: string, password: string) { const r = await call<Session>("POST", "/auth/reset", { email, code, password }); if (!r.ok) return r.error; change(r.data); return ""; }
export const sendVerify = () => said("/auth/verify/send", {});
export const verify = (code: string) => person("/auth/verify", { code });
export const sendNewEmail = (email: string, password: string) => said("/auth/email", { email, password });
export const confirmNewEmail = (code: string) => person("/auth/email/confirm", { code });
export const changePassword = (old: string, password: string) => said("/auth/password", { old, password });
/** Deletes the account on the server, and then everything of it in this browser. */
export async function deleteAccount(password: string): Promise<string> {
  const id = current?.user.id, e = await said("/auth/delete", { password }); if (e) return e;
  try { for (const k of Object.keys(localStorage)) if (id && k.includes(id)) localStorage.removeItem(k); } catch { /* storage is blocked, so nothing was kept */ }
  change(null); return "";
}
/** False when the server has no mail service, so nothing that needs an email is offered. */
export const canMail = async () => { const r = await call<{ mail?: boolean }>("GET", "/health"); return r.ok && r.data?.mail === true; };
/** Fresh facts about the signed-in person, for example that the address was confirmed on another device. */
export const refreshMe = async () => { const at = current?.token, r = await call<Person>("GET", "/auth/me"); if (r.ok && current && current.token === at && (r.data.email !== current.user.email || !!r.data.verified !== !!current.user.verified)) change({ ...current, user: r.data }); };
/** Asked when the sign-in page opens, so nobody types a password into a server that is not there. */
export const serverUp = async () => { const r = await call<{ ok?: boolean }>("GET", "/health"); return r.ok && r.data?.ok === true; };
/** False when the server clears its data on every restart, so people can be told to keep a backup. Null when unknown. */
export const keepsData = async () => { const r = await call<{ storage?: { permanent?: boolean } }>("GET", "/health"); return r.ok ? r.data?.storage?.permanent ?? null : null; };

/** Which version of each project this browser last saw on the server. A save says what it was based on, so the server can notice when another device was faster. */
const BASE = "briefready.base.v1";
const bases = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem(BASE) ?? "{}") as Record<string, number>; } catch { return {}; } };
const keep = (f: (b: Record<string, number>) => void) => { const b = bases(); f(b); try { localStorage.setItem(BASE, JSON.stringify(b)); } catch { /* a full browser store only loses the early warning */ } };
const idOf = (id: string) => (current?.user.id ?? "") + "/" + id;
/** Called with the account's list. A project with unsent changes keeps the version those changes were based on. */
export const seen = (list: Project[], unsent: string[]) => keep(b => { for (const p of list) if (!unsent.includes(p.id)) b[idOf(p.id)] = p.updated; });

export async function cloudList(): Promise<Project[] | null> { const r = await call<Project[]>("GET", "/projects"); return r.ok ? r.data : null; }
/** Ids of deleted projects. Null when unknown, and then nothing may be sent back by mistake. */
export async function cloudGone(): Promise<string[] | null> { const r = await call<string[]>("GET", "/gone"); return r.ok ? r.data : null; }
/** Older versions and deleted projects that the account still keeps. */
export interface Copy { id: string; project: string; name: string; /** Seconds. */ at: number; deleted: boolean }
export const cloudCopies = () => call<Copy[]>("GET", "/copies");
export const cloudCopy = (id: string) => call<Project>("GET", "/copies/" + encodeURIComponent(id));
export const dropCopy = (id: string) => call("DELETE", "/copies/" + encodeURIComponent(id));
/** The times of the versions this browser has sent. A save can arrive while its answer is lost, and then the server holds one of these. */
const SENT = "briefready.sent.v1";
const sentAll = (): string[] => { try { const v = JSON.parse(localStorage.getItem(SENT) ?? "[]") as string[]; return Array.isArray(v) ? v : []; } catch { return []; } };
const stampOf = (p: Project) => idOf(p.id) + "@" + p.updated;
export const wasMine = (p: Project) => sentAll().includes(stampOf(p));
/** Returns the other version when somebody saved this project on another device in the meantime. Nothing is overwritten then. */
export async function cloudPut(p: Project, restore = false): Promise<{ ok: boolean; other?: Project; gone?: boolean }> {
  try { localStorage.setItem(SENT, JSON.stringify([...sentAll().filter(x => x !== stampOf(p)), stampOf(p)].slice(-300))); } catch { /* only costs an extra copy */ }
  // 0 means "I have never seen this project on the server", so a version that is there is reported and not overwritten.
  const key = idOf(p.id), r = await call("PUT", "/projects/" + encodeURIComponent(p.id), p, { "X-Base": String(bases()[key] ?? 0), ...(restore ? { "X-Restore": "1" } : {}) });
  if (r.ok) { keep(b => { b[key] = p.updated; }); return { ok: true }; }
  const other = r.status === 409 ? (r.body as { current?: Project } | null)?.current : undefined;
  if (other) keep(b => { b[key] = other.updated; });
  return { ok: false, other, gone: r.status === 410 };
}
export const cloudSave = async (p: Project) => { const r = await cloudPut(p); return r.ok || (!!r.gone && (await cloudPut(p, true)).ok); };
export const cloudDelete = async (id: string) => { const r = await call("DELETE", "/projects/" + encodeURIComponent(id)); if (r.ok) keep(b => { delete b[idOf(id)]; }); return r.ok; };
