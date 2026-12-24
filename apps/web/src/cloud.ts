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

export type Reply<T> = { ok: true; data: T } | { ok: false; status: number; error: string };
/** One call to the server. Status 0 means it could not be reached. */
export async function call<T>(method: string, path: string, body?: unknown): Promise<Reply<T>> {
  if (!API_URL) return { ok: false, status: 0, error: NO_SERVER };
  const token = current?.token;
  try {
    const r = await fetch(API_URL + path, { method, signal: AbortSignal.timeout(60000), body: body === undefined ? undefined : JSON.stringify(body),
      headers: { ...(body === undefined ? {} : { "Content-Type": "application/json" }), ...(token ? { Authorization: "Bearer " + token } : {}) } });
    const d = await r.json().catch(() => null);
    if (r.ok) return { ok: true, data: d as T };
    // The sign-in has expired: go back to signed out. Unsent changes stay on this device.
    if (r.status === 401 && token && token === current?.token && !path.startsWith("/auth/sign")) change(null);
    return { ok: false, status: r.status, error: typeof d?.detail === "string" ? d.detail : "That did not work. Try again." };
  } catch { return { ok: false, status: 0, error: NO_SERVER }; }
}

/** Both return "" when signed in, or a message to show. */
const enter = async (path: string, email: string, password: string) => { const r = await call<Session>("POST", path, { email, password }); if (!r.ok) return r.error; change(r.data); return ""; };
export const signIn = (email: string, password: string) => enter("/auth/signin", email, password);
export const signUp = (email: string, password: string) => enter("/auth/signup", email, password);
export async function signOut(): Promise<void> { await call("POST", "/auth/signout"); change(null); }
/** Asked when the sign-in page opens, so nobody types a password into a server that is not there. */
export const serverUp = async () => { const r = await call<{ ok?: boolean }>("GET", "/health"); return r.ok && r.data?.ok === true; };

export async function cloudList(): Promise<Project[] | null> { const r = await call<Project[]>("GET", "/projects"); return r.ok ? r.data : null; }
export const cloudSave = async (p: Project) => (await call("PUT", "/projects/" + encodeURIComponent(p.id), p)).ok;
export const cloudDelete = async (id: string) => (await call("DELETE", "/projects/" + encodeURIComponent(id))).ok;
