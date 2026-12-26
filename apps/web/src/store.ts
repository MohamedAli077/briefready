import { SAMPLES, SAMPLE } from "./data";
import type { ApprovalLink } from "./approval/links";
import type { AskLink } from "./asks/links";
import type { Agreement } from "./approval/agreement";
import { type Book, type Deal, type Method } from "./deal/book";
import type { Lang } from "./lang";
import type { Question, Requirement } from "./types";

/** Local cache of projects, one list per account ("" = this device, signed out). The account copy lives on the server (see cloud.ts, sync.ts). */
/** "by" is set when the client approved through a link and typed a name. */
export interface Signed { at: string; reqs: Requirement[]; by?: string;
  /** Exactly what the client agreed to, how, and which version it is. Absent in approvals from before Round 3. */
  agreement?: Agreement; deal?: Deal; how?: Method; n?: number }
export interface Project {
  id: string; name: string; updated: number; score: number;
  raw: string; me: string; exclude: string[]; from: string;
  replies: string[]; typeOv?: string; weights: Record<string, number>; signed?: Signed;
  /** The findings as last seen, including AI results and the user's own decisions. Absent in projects saved before 0.7. */
  reqs?: Requirement[];
  /** Signatures of findings the user removed. */
  removed?: string[];
  /** Ids of ticked deliverables. */
  done?: string[];
  /** The user's choices in step 2: own and added questions, unticked ones, rewordings and an edited message. */
  asks?: Asks;
  /** The latest approval link sent to the client. */
  approval?: ApprovalLink;
  /** The latest link with questions. */
  ask?: AskLink;
  /** The language the client reads, once the user has chosen it. */
  lang?: Lang;
  /** Price, payments, versions, changes and everything after the yes. Absent in older projects. */
  book?: Book;
}
export interface Asks { extra: Question[]; gone: string[]; edits: Record<string, string>; msg: string | null }
const BASE = "briefready.projects.v1";
export const DEVICE = "";
/** Demos the user has not chosen to keep. Only the latest few stay, so Back and Refresh can return to them. */
export const DRAFTS = "drafts";
export const saveDraft = (p: Project) => replaceProjects([p, ...listProjects(DRAFTS).filter(x => x.id !== p.id)].slice(0, 5), DRAFTS);
let scope = DEVICE;
/** Switches the local cache to a user (or back to the device list). */
export const setScope = (uid: string) => { scope = uid; };
export const getScope = () => scope;
const keyOf = (uid: string) => (uid ? BASE + "." + uid : BASE);
const SET = "briefready.settings.v1";
export const LIMIT = 200;

const read = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : d; } catch { return d; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const byDate = (a: Project, b: Project) => b.updated - a.updated;

export const listProjects = (uid = scope): Project[] => read<Project[]>(keyOf(uid), []).filter(valid).sort(byDate);
/** Replaces the whole list, for example after merging with the account. */
export const replaceProjects = (ps: Project[], uid = scope) => write(keyOf(uid), [...ps].sort(byDate).slice(0, LIMIT));
export const saveProject = (p: Project, uid = scope): boolean => replaceProjects([p, ...listProjects(uid).filter(x => x.id !== p.id)], uid);
export const deleteProject = (id: string, uid = scope) => replaceProjects(listProjects(uid).filter(p => p.id !== id), uid);
export const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

/** Projects with changes that have not reached the account yet. */
const pendKey = (uid: string) => keyOf(uid) + ".pending";
export const pendingIds = (uid = scope): string[] => read<string[]>(pendKey(uid), []);
export const markPending = (id: string, on: boolean, uid = scope) => write(pendKey(uid), on ? [...new Set([...pendingIds(uid), id])] : pendingIds(uid).filter(x => x !== id));

/** Everything that counts as a change to a project. The time and the derived score do not. */
export const contentOf = (p: Project) => JSON.stringify({ ...p, updated: 0, score: 0 });

/** Projects of an account that no longer exists on the server, for example after free hosting cleared it. Same browser, same email. */
const PEOPLE = "briefready.people.v1";
export function rememberPerson(email: string, uid: string): string[] {
  const all = read<Record<string, string[]>>(PEOPLE, {}), k = email.toLowerCase(), before = (all[k] ?? []).filter(x => x !== uid);
  write(PEOPLE, { ...all, [k]: [uid, ...before].slice(0, 5) });
  return before;
}
/** Copies projects from those earlier accounts that this one does not have yet. */
export function rescue(uid: string, before: string[]): Project[] {
  const have = new Set(listProjects(uid).map(p => p.id)), found = before.flatMap(b => listProjects(b)).filter(p => !have.has(p.id) && (have.add(p.id), true));
  if (found.length) replaceProjects([...listProjects(uid), ...found], uid);
  return found;
}

/** Combines the account's list with this device's copy: the newer version of each project wins. */
export function reconcile(cloud: Project[], local: Project[], pending: string[], gone: string[] = []): { list: Project[]; push: Project[] } {
  const byId = new Map(cloud.map(p => [p.id, p])), push: Project[] = [];
  for (const p of local) {
    const c = byId.get(p.id);
    // Deleted on another device, and nothing was changed here since: it stays deleted.
    if (!c && gone.includes(p.id) && !pending.includes(p.id)) continue;
    // Two seconds of tolerance: older versions stamped the two copies a few milliseconds apart.
    // Edits that were never sent are sent now, even when the account has a later version. The server then reports that one, and it is kept as a copy.
    if (!c || pending.includes(p.id) || p.updated > c.updated + 2000) { byId.set(p.id, p); push.push(p); }
  }
  return { list: [...byId.values()].sort(byDate), push };
}

const squash = (s: string) => s.replace(/\d{2}\/\d{2}\/\d{4}/g, "").replace(/\s+/g, " ").trim();
const DEMOS = new Set([SAMPLE, ...SAMPLES.map(s => s.text)].map(squash));
/** True for the built-in example messages (any version of their dates). */
export const isDemo = (raw: string) => DEMOS.has(squash(raw));

/** Every project of the demo workspace has an id that starts like this. */
export const DEMO_TAG = "demows-";
function valid(p: unknown): p is Project {
  const x = p as Project;
  return !!x && typeof x.id === "string" && typeof x.raw === "string" && Array.isArray(x.replies) && typeof x.name === "string";
}
export const exportProjects = (ps = listProjects()) => JSON.stringify({ app: "BriefReady", version: 1, projects: ps }, null, 2);
/** Restores projects from a backup without replacing newer ones. Null when the file is not a backup.
 * "restored" holds only what is really here afterwards. "lost" counts what did not fit: the browser is full, or the list has its most projects. */
export function importProjects(json: string): { restored: Project[]; kept: number; lost: number; /** Made-up projects of the demo. They never join real ones. */ demo: number } | null {
  let data: unknown;
  try { data = JSON.parse(json); } catch { return null; }
  const list = (data as { projects?: unknown[] })?.projects;
  if (!Array.isArray(list)) return null;
  const good = list.filter(valid), mine = good.filter(p => !p.id.startsWith(DEMO_TAG)), items = mine.map(p => ({ ...p, exclude: p.exclude ?? [], from: p.from ?? "", weights: p.weights ?? {}, me: p.me ?? "", score: p.score ?? 0, updated: p.updated ?? 0 }));
  const now = new Map(listProjects().map(p => [p.id, p]));
  const newer = items.filter(p => !now.has(p.id) || now.get(p.id)!.updated < p.updated);
  // A project that is not here goes in only while there is room. It must never push out another one.
  let room = LIMIT - now.size; const fits = newer.filter(p => now.has(p.id) || room-- > 0);
  for (const p of fits) now.set(p.id, p);
  if (fits.length) replaceProjects([...now.values()]);
  const here = new Map(listProjects().map(p => [p.id, p])), restored = fits.filter(p => here.get(p.id)?.updated === p.updated);
  return { restored, kept: items.length - newer.length, lost: newer.length - restored.length, demo: good.length - mine.length };
}
export interface Settings { yourName: string }
export const getSettings = (): Settings => read<Settings>(SET, { yourName: "" });
export const setSettings = (s: Settings) => write(SET, s);
