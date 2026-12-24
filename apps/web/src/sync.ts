import { cloudSave } from "./cloud";
import { getScope, listProjects, markPending, type Project } from "./store";

export type SyncState = "saved" | "saving" | "failed";
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const waiting = new Map<string, { p: Project; uid: string }>();
let listener: (s: SyncState) => void = () => undefined;
export const onSync = (f: (s: SyncState) => void) => { listener = f; };

async function push(id: string): Promise<boolean> {
  const w = waiting.get(id); if (!w) return true;
  clearTimeout(timers.get(id)); waiting.delete(id);
  if (w.uid !== getScope()) return false; // never write one account's project into another
  const ok = await cloudSave(w.p);
  if (ok && !waiting.has(id)) markPending(id, false, w.uid);
  if (!waiting.has(id)) listener(ok ? "saved" : "failed");
  return ok;
}
/** Sends a project to the account shortly after the last edit. The change is remembered on this device until it arrives. */
export function queueSave(p: Project): void {
  markPending(p.id, true);
  clearTimeout(timers.get(p.id));
  waiting.set(p.id, { p, uid: getScope() }); listener("saving");
  timers.set(p.id, setTimeout(() => void push(p.id), 700));
}
/** Sends everything that is still waiting now: before signing out, leaving the page or retrying. */
export const flushSaves = () => Promise.all([...waiting.keys()].map(push));
export function dropSave(id: string) { clearTimeout(timers.get(id)); waiting.delete(id); markPending(id, false); }
export function retrySaves(ids: string[]) { listProjects().filter(p => ids.includes(p.id)).forEach(queueSave); return flushSaves(); }
