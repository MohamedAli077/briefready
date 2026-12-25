import { cloudPut, cloudSave } from "./cloud";
import { contentOf, getScope, listProjects, markPending, newId, saveProject, type Project } from "./store";

export type SyncState = "saved" | "saving" | "failed";
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const waiting = new Map<string, { p: Project; uid: string }>();
let listener: (s: SyncState) => void = () => undefined;
export const onSync = (f: (s: SyncState) => void) => { listener = f; };
let onCopy: (copy: Project) => void = () => undefined;
/** Told when a project was changed on two devices at once and the other version was kept as a copy. */
export const onConflict = (f: (copy: Project) => void) => { onCopy = f; };

/** Saves this version, and keeps the one from the other device next to it, so no work is lost. */
async function put(p: Project): Promise<boolean> {
  const r = await cloudPut(p);
  if (r.ok || !r.other) return r.ok;
  if (contentOf(r.other) !== contentOf(p)) {
    // Links stay with the original only, so one client answer is never applied twice.
    const copy: Project = { ...r.other, id: newId(), name: r.other.name + " (from another device)", approval: undefined, ask: undefined };
    if (!(await cloudSave(copy))) return false;
    saveProject(copy); onCopy(copy);
  }
  return (await cloudPut(p)).ok;
}

async function push(id: string): Promise<boolean> {
  const w = waiting.get(id); if (!w) return true;
  clearTimeout(timers.get(id)); waiting.delete(id);
  if (w.uid !== getScope()) return false; // never write one account's project into another
  const ok = await put(w.p);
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
