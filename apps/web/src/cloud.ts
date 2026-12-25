import { API_URL } from "./api";
import type { Project } from "./store";

/** Accounts and saved projects, kept in BriefReady's own database (services/api/app/db.py). */
export interface Session { token: string; user: { id: string; email: string } }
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
/** Returns the other version when somebody saved this project on another device in the meantime. Nothing is overwritten then. */
export async function cloudPut(p: Project): Promise<{ ok: boolean; other?: Project }> {
  const base = bases()[idOf(p.id)], r = await call("PUT", "/projects/" + encodeURIComponent(p.id), p, base === undefined ? {} : { "X-Base": String(base) });
  if (r.ok) { keep(b => { b[idOf(p.id)] = p.updated; }); return { ok: true }; }
  const other = r.status === 409 ? (r.body as { current?: Project } | null)?.current : undefined;
  if (other) keep(b => { b[idOf(p.id)] = other.updated; });
  return { ok: false, other };
}
export const cloudSave = async (p: Project) => (await cloudPut(p)).ok;
export const cloudDelete = async (id: string) => { const r = await call("DELETE", "/projects/" + encodeURIComponent(id)); if (r.ok) keep(b => { delete b[idOf(id)]; }); return r.ok; };
