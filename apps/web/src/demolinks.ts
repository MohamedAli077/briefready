import { apart } from "./apart";
import type { Reply } from "./cloud";

/**
 * Links made inside the demo. They work like real ones, but they live only in this browser and never reach the server.
 * The answers follow the same rules as services/api, so the demo shows what really happens.
 */
const KEY = "briefready.demo.links.v1", MARK = "de30de30de30";
interface Given { id: string; picks: string[]; text: string; unsure: boolean }
interface Kept { kind: "asks" | "approvals"; key: string; payload: Record<string, unknown>; status: string; group?: string; name?: string; note?: string; parts?: string[]; at?: number; lang?: string; answers?: Given[] }
type All = Record<string, Kept>;

export const isDemoLink = (token = "") => token.startsWith(MARK);
const load = (): All => { try { return JSON.parse(localStorage.getItem(KEY) ?? "{}") as All; } catch { return {}; } };
/** False when the browser has no room or keeps nothing. The client's page is another tab, so a link that is not stored cannot open. */
const save = (a: All) => { try { localStorage.setItem(KEY, JSON.stringify(a)); return true; } catch { return false; } };
const FULL = "This browser could not save it. Free some space or leave private browsing, then try again.";
export const clearDemoLinks = () => { try { localStorage.removeItem(KEY); } catch { /* nothing was kept */ } };
const hex = (n: number) => [...crypto.getRandomValues(new Uint8Array(n))].map(b => b.toString(16).padStart(2, "0")).join("");
const ok = <T,>(data: unknown): Reply<T> => ({ ok: true, data: data as T }), no = <T,>(status: number, error: string): Reply<T> => ({ ok: false, status, error });

/** Characters as the server counts them: an emoji is one, and it is never cut in half. */
const size = (s: string) => [...s].length, cut = (s: string, n: number) => [...s].slice(0, n).join("");
const list = (x: unknown, most: number): x is unknown[] => Array.isArray(x) && x.length <= most, text = (x: unknown, most: number) => typeof x === "string" && size(x) <= most;
/** What the server turns away before it looks at the link: the models Answer and Answers in services/api. */
function shaped(kind: Kept["kind"], b: { name?: unknown; lang?: unknown; answers?: unknown; status?: unknown; note?: unknown; parts?: unknown } | undefined): boolean {
  if (!b || !text(b.name, 200)) return false;
  if (kind === "approvals") return ["yes", "change", "no", "partial"].includes(b.status as string) && text(b.note === undefined ? "" : b.note, 5000) && list(b.parts === undefined ? [] : b.parts, 300) && ((b.parts ?? []) as unknown[]).every(p => text(p, 40));
  return ["en", "hi", "te"].includes((b.lang === undefined ? "en" : b.lang) as string) && list(b.answers, 41) && (b.answers as Partial<Given>[]).every(g => !!g && text(g.id, 60) && text(g.text === undefined ? "" : g.text, 1000) && list(g.picks === undefined ? [] : g.picks, 15) && (g.picks ?? []).every(p => typeof p === "string"));
}

/** The same check as _point in services/api/app/accounts.py: the part is really in the agreement. */
const inIt = (shown: Record<string, unknown>, part: string) => {
  if (part === "scope") return true;
  if (part === "price" || part === "date") return !!shown[part];
  const m = part.match(/^(confirmed|limits|provides|excluded|pays|costs|terms|assumed):(\d{1,4})$/), xs = m && shown[m[1]];
  return Array.isArray(xs) && +m![2] < xs.length;
};
/** What is wrong with an answer to an agreement or to finished work. The same rules as the server's. */
function wrong(shown: Record<string, unknown>, status: string, note: string, parts: string[]): string {
  if (status === "change" && size(note) < 3) return "Say what should change.";
  if ("delivery" in shown) {
    // "All fine" together with a part that is not fine says two things at once.
    const items = (shown.delivery as { items?: unknown[] } | null)?.items, n = Array.isArray(items) ? items.length : 0;
    if (status === "yes") return parts.every(p => Array.from({ length: n }, (_, i) => "ok:" + i).includes(p)) ? "" : "Choose an answer for every part.";
    const said = new Map([...new Set(parts)].filter(p => p.includes(":")).map(p => [p.slice(p.indexOf(":") + 1), p.slice(0, p.indexOf(":"))]));
    const whole = new Set(parts).size === n && said.size === n && Array.from({ length: n }, (_, i) => said.get(String(i))).every(v => v === "ok" || v === "fix" || v === "none"), good = [...said.values()].filter(v => v === "ok").length;
    if (!whole || status === "no" || (status === "partial") !== (good > 0 && good < n) || good === n) return "Choose an answer for every part.";
    return size(note) < 3 ? "Write in a few words what is missing or wrong." : "";
  }
  if (status === "no" && !shown.change) return "Only a change can be declined. Say what should change instead.";
  if (status === "partial" && (!parts.length || !parts.every(p => inIt(shown, p)) || !!shown.change)) return "Choose the parts you agree with.";
  return "";
}

/** Answers a call about a demo link right here. Undefined means the call is about something real. */
export function demoCall<T>(method: string, path: string, body?: unknown, extra: Record<string, string> = {}): Reply<T> | undefined {
  const m = path.match(/^\/(asks|approvals)(?:\/([0-9a-f]+)(?:\/(answer|withdraw|in)(?:\/\w+)?)?)?$/); if (!m) return;
  const kind = m[1] as Kept["kind"], token = m[2] ?? "", what = m[3], all = load();
  if (!token) {
    if (method !== "POST" || !apart()) return;
    const old = all[extra["X-Replaces"] ?? ""], group = extra["X-Group"] || undefined;
    if (old && old.key === extra["X-Link-Key"]) { if (old.status === "pending") old.status = "withdrawn"; else if (old.status !== "withdrawn") return no(409, "The client has just answered the last link. Look at the answer first."); }
    if (group && Object.values(all).some(x => x.group === group && x.status === "yes")) return no(409, "The client has just answered the last link. Look at the answer first.");
    const made = { token: MARK + hex(10), key: hex(16) };
    all[made.token] = { kind, key: made.key, payload: JSON.parse(JSON.stringify(body)) as Record<string, unknown>, status: "pending", group };
    return save(all) ? ok(made) : no(507, FULL);
  }
  if (!isDemoLink(token)) return;
  const l = all[token]; if (!l || l.kind !== kind) return what === "withdraw" ? ok({ ok: false, status: "gone" }) : no(404, "This link does not exist or has expired.");
  if (what === "in") return ok({ texts: {} }); // no AI in the demo: a line that is not in our own list stays as it was written
  if (what === "withdraw") { if ((body as { key?: string })?.key !== l.key) return no(404, "This link does not exist or has expired."); if (l.status === "pending") { l.status = "withdrawn"; if (!save(all)) return no(507, FULL); } return ok({ ok: l.status === "withdrawn", status: l.status }); }
  if (what === "answer") {
    const b = body as { name: string; lang?: string; answers?: Partial<Given>[]; status?: string; note?: string; parts?: string[] };
    if (!shaped(kind, b)) return no(422, "That did not work. Try again.");
    if (size(b.name.trim()) < 2) return no(400, "Type your name first.");
    const name = cut(b.name.trim(), 80);
    if (kind === "asks") {
      if (l.status !== "pending") return no(409, l.status === "withdrawn" ? "This link was replaced. Ask the sender for the latest one." : "The answers were already sent.");
      const known = new Set([...(l.payload.questions as { id: string }[] ?? []).map(q => q.id), "extra"]), given = new Map<string, Given>();
      for (const g of b.answers ?? []) { const picks = (g.picks ?? []).map(p => cut(p.trim(), 120)).filter(Boolean), text = (g.text ?? "").trim(); if (g.id && known.has(g.id) && (g.unsure || picks.length || text)) given.set(g.id, { id: g.id, picks, text, unsure: !!g.unsure && !picks.length && !text }); }
      if (!given.size) return no(400, "Answer at least one question.");
      Object.assign(l, { status: "done", name, lang: b.lang ?? "en", answers: [...given.values()], at: Date.now() }); return save(all) ? ok({ ok: true, status: "done" }) : no(507, FULL);
    }
    const note = cut((b.note ?? "").trim(), 1000), parts = [...new Set(b.parts ?? [])].sort(), bad = wrong(l.payload, b.status ?? "", note, b.parts ?? []); if (bad) return no(400, bad);
    // The first answer counts, and only one offer for the same version can get a yes.
    if (l.status === "pending") {
      Object.assign(l, { status: b.status, name, note: note || null, parts: b.status === "partial" || ("delivery" in l.payload && b.status === "change") ? parts : undefined, at: Date.now() });
      if (b.status === "yes" && l.group) for (const x of Object.values(all)) if (x !== l && x.group === l.group && x.status === "pending") x.status = "withdrawn";
      if (!save(all)) return no(507, FULL);
    }
  }
  const payload = l.status === "withdrawn" ? null : l.payload;
  if (kind === "asks") return ok({ payload, status: l.status, ...(l.answers && extra["X-Link-Key"] === l.key ? { name: l.name, lang: l.lang, answers: l.answers } : {}) });
  return ok({ payload, status: l.status, name: l.name ?? null, note: l.note ?? null, parts: l.parts ?? null, answered_at: l.at ? new Date(l.at).toISOString() : null });
}
