import { useSyncExternalStore } from "react";
import { call } from "./cloud";

/**
 * Links that should stop working. A link counts as cancelled only when the server says so, because until then the client
 * can still open it. What could not be confirmed is kept in this browser and tried again, also after a reload.
 */
export type Kind = "approvals" | "asks";
export interface Closing { kind: Kind; token: string; key: string; pid: string; at: number;
  /** The freelancer pressed Cancel. Otherwise the link was replaced or overtaken by something newer. */
  asked: boolean;
  /** Set while the server is being asked, and after it could not be reached. */
  state: "busy" | "unsure";
  /** The client had answered it before it was closed, and its project was not open. It is looked at again when that project opens. */
  late?: boolean }
/** "closed": nobody can use it any more. "answered": the client was faster. "unsure": the server did not say. */
export type Closed = "closed" | "answered" | "unsure";

const KEY = "briefready.closing.v1";
const load = (): Closing[] => { try { const x = JSON.parse(localStorage.getItem(KEY) ?? "[]") as Closing[]; return Array.isArray(x) ? x.filter(i => i?.token && i.key).map(i => ({ ...i, state: "unsure" })) : []; } catch { return []; } };
let list: Closing[] | undefined;
const all = () => (list ??= load());
const heard = new Set<() => void>();
const put = (next: Closing[]) => { list = next; try { if (next.length) localStorage.setItem(KEY, JSON.stringify(next)); else localStorage.removeItem(KEY); } catch { /* it stays in memory until the page closes */ } heard.forEach(f => f()); };
export const useClosing = () => useSyncExternalStore(f => { heard.add(f); return () => { heard.delete(f); }; }, all);
export const closingNow = all;
/** Forgets what was read from the browser. Only the tests need this. */
export const resetClosing = () => { list = undefined; busy.clear(); };

const busy = new Map<string, Promise<Closed>>();
let done: (c: Closing, r: Closed) => boolean = () => false;
/** Told how every attempt ended. Returns true when it belongs to the open project. */
export const onClosed = (f: typeof done) => { done = f; };

async function ask(c: Closing): Promise<Closed> {
  const r = await call<{ ok: boolean; status?: string }>("POST", `/${c.kind}/${c.token}/withdraw`, { key: c.key });
  let now = r.ok ? r.data?.status ?? (r.data?.ok ? "withdrawn" : "") : "";
  // An older server only says yes or no, so the link itself is looked at.
  if (r.ok && !now) { const l = await call<{ status: string }>("GET", `/${c.kind}/${c.token}`); now = l.ok ? l.data.status : l.status === 404 ? "gone" : ""; }
  return now === "withdrawn" || now === "gone" ? "closed" : ["yes", "no", "change", "partial", "done"].includes(now) ? "answered" : "unsure";
}
/** Asks the server to stop a link. A second call for the same link waits for the first one. */
export function closeLink(x: Omit<Closing, "at" | "state">): Promise<Closed> {
  const running = busy.get(x.token); if (running) return running;
  const c: Closing = { ...x, asked: x.asked || !!all().find(i => i.token === x.token)?.asked, at: Date.now(), state: "busy" };
  put([...all().filter(i => i.token !== c.token), c]);
  const p = ask(c).then(r => {
    busy.delete(c.token);
    const seen = done(c, r), keep = r === "unsure" || (r === "answered" && !c.asked && !seen);
    put(keep ? all().map(i => (i.token === c.token ? { ...i, state: "unsure", late: r === "answered" || undefined } : i)) : all().filter(i => i.token !== c.token));
    return r;
  });
  busy.set(c.token, p); return p;
}
/** Tries everything that is still open once more. */
export const retryClosing = (pid = "") => Promise.all(all().filter(c => c.state === "unsure" && (!c.late || c.pid === pid)).map(closeLink));
