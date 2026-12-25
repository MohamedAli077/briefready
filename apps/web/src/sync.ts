import { cloudDelete, cloudPut, wasMine } from "./cloud";
import { contentOf, getScope, listProjects, markPending, newId, pendingIds, saveProject, type Project } from "./store";

export type SyncState = "saved" | "saving" | "failed";
const timers = new Map<string, ReturnType<typeof setTimeout>>();
const waiting = new Map<string, { p: Project; uid: string }>();
/** Saves on their way, one at a time for each project, so a slow answer is never overtaken by the next save. */
const going = new Map<string, Promise<boolean>>();
let listener: (s: SyncState) => void = () => undefined;
export const onSync = (f: (s: SyncState) => void) => { listener = f; };
let onCopy: (copy: Project) => void = () => undefined;
/** Told when a project was changed on two devices at once and the other version was kept as a copy. */
export const onConflict = (f: (copy: Project) => void) => { onCopy = f; };
/** "saved" only when nothing is on its way and nothing is left to send. */
const tell = () => listener(waiting.size || going.size ? "saving" : pendingIds().length ? "failed" : "saved");

/** A copy keeps only the links that the original does not have, so one client answer is never applied twice and none is lost. */
function copyOf(other: Project, p: Project): Project {
  const mine = new Set([p.approval?.token, p.ask?.token, ...(p.book?.orders ?? []).map(o => o.token), ...(p.book?.handins ?? []).map(h => h.token)].filter(Boolean)), b = other.book;
  return { ...other, id: newId(), name: other.name + " (from another device)", approval: mine.has(other.approval?.token) ? undefined : other.approval, ask: mine.has(other.ask?.token) ? undefined : other.ask,
    ...(b ? { book: { ...b, orders: (b.orders ?? []).map(o => (o.state === "sent" && mine.has(o.token) ? { ...o, state: "withdrawn" as const, token: undefined, key: undefined } : o)), handins: (b.handins ?? []).filter(h => h.state !== "sent" || !mine.has(h.token)) } } : {}) };
}
/** The newest version on this device. Another tab may have written one after this save was planned. */
const newest = (p: Project, uid: string) => { const q = listProjects(uid).find(x => x.id === p.id); return q && q.updated > p.updated ? q : p; };

/** Saves this version, and keeps the one from the other device next to it, so no work is lost. */
async function put(first: Project, uid: string): Promise<{ ok: boolean; sent: Project }> {
  let p = first;
  for (let n = 0; n < 4; n++) {
    if (uid !== getScope()) break; // never write one account's project into another
    p = newest(p, uid);
    const r = await cloudPut(p);
    if (r.ok || !r.other) return { ok: r.ok, sent: p };
    if (uid !== getScope()) break;
    // A version this browser sent earlier, whose answer never arrived, is not somebody else's work.
    if (!wasMine(r.other) && contentOf(r.other) !== contentOf(p)) {
      const copy = copyOf(r.other, p);
      saveProject(copy, uid); markPending(copy.id, true, uid); onCopy(copy);
      if ((await cloudPut(copy)).ok) markPending(copy.id, false, uid);
    }
  }
  return { ok: false, sent: p };
}

function push(id: string): Promise<boolean> {
  clearTimeout(timers.get(id));
  const before = going.get(id); if (before) return before.then(() => push(id));
  const w = waiting.get(id); if (!w) return Promise.resolve(!pendingIds().includes(id));
  waiting.delete(id);
  if (w.uid !== getScope()) return Promise.resolve(false);
  const run = put(w.p, w.uid).catch(() => ({ ok: false, sent: w.p })).then(({ ok, sent }) => {
    going.delete(id);
    if (ok && !waiting.has(id) && newest(sent, w.uid) === sent) markPending(id, false, w.uid);
    if (w.uid === getScope()) tell();
    return ok;
  });
  going.set(id, run); return run;
}
/** Sends a project to the account shortly after the last edit. The change is remembered on this device until it arrives. */
export function queueSave(p: Project): void {
  markPending(p.id, true);
  clearTimeout(timers.get(p.id));
  waiting.set(p.id, { p, uid: getScope() }); tell();
  timers.set(p.id, setTimeout(() => void push(p.id), 700));
}
/** Sends everything that is still waiting now: before signing out, leaving the page or retrying. */
export const flushSaves = () => Promise.all([...new Set([...going.keys(), ...waiting.keys()])].map(push));
/** Deletes a project from the account. A save that is on its way is finished first, so it cannot bring the project back. */
export async function removeProject(id: string): Promise<boolean> {
  const w = waiting.get(id); clearTimeout(timers.get(id)); waiting.delete(id);
  await going.get(id);
  const ok = await cloudDelete(id);
  if (ok) markPending(id, false); else if (w && w.uid === getScope() && !waiting.has(id)) queueSave(w.p);
  tell(); return ok;
}
export function retrySaves(ids: string[]) { listProjects().filter(p => ids.includes(p.id) && !waiting.has(p.id) && !going.has(p.id)).forEach(queueSave); return flushSaves(); }
