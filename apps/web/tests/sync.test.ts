import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** A small server with the same rules as services/api/app/db.py save_project. Slow or broken when a test says so. */
type P = import("../src/store").Project;
interface Row { data: string; updated: number }
const mem = new Map<string, string>();
let rows: Map<string, Row>, puts: { user: string; id: string; updated: number }[], delay: number[], lose: number, down: boolean;
const reply = (status: number, body: unknown) => ({ ok: status < 400, status, json: async () => body }) as Response;
const server = async (url: string, o: RequestInit = {}) => {
  const h = o.headers as Record<string, string>, user = h.Authorization?.slice(7) ?? "", id = decodeURIComponent(url.split("/projects/")[1] ?? "");
  const text = String(o.body ?? ""), wait = delay.shift() ?? 0; if (wait) await new Promise(r => setTimeout(r, wait)); if (down) throw new TypeError("offline");
  const key = user + "/" + id;
  if (o.method === "DELETE") { rows.delete(key); return reply(200, { ok: true }); }
  if (o.method === "GET") return reply(200, [...rows].filter(([k]) => k.startsWith(user + "/")).map(([, r]) => JSON.parse(r.data)));
  const p = JSON.parse(text) as P, base = h["X-Base"] === undefined ? undefined : Number(h["X-Base"]), now = rows.get(key); puts.push({ user, id, updated: p.updated });
  if (base !== undefined && now && now.updated !== base && now.data !== text) return reply(409, { detail: "changed", current: JSON.parse(now.data) });
  rows.set(key, { data: text, updated: p.updated });
  if (lose > 0) { lose--; throw new TypeError("the answer was lost"); }
  return reply(200, { ok: true });
};
const session = (id: string) => mem.set("briefready.session.v1", JSON.stringify({ token: id, user: { id, email: id + "@example.test" } }));
const project = (name: string, updated: number, more: Partial<P> = {}): P => ({ id: "p1", name, updated, score: 0, raw: "I need a website", me: "", exclude: [], from: "", replies: [], weights: {}, ...more });
async function app(user = "u1") { vi.resetModules(); session(user); const store = await import("../src/store"), sync = await import("../src/sync"), cloud = await import("../src/cloud"); store.setScope(user); const states: string[] = [], copies: P[] = []; sync.onSync(s => states.push(s)); sync.onConflict(c => copies.push(c)); return { store, sync, cloud, states, copies, edit: (p: P) => { store.saveProject(p); sync.queueSave(p); } }; }
const names = (user = "u1") => [...rows].filter(([k]) => k.startsWith(user + "/")).map(([, r]) => (JSON.parse(r.data) as P).name).sort();

beforeEach(() => { vi.useFakeTimers(); mem.clear(); rows = new Map(); puts = []; delay = []; lose = 0; down = false; vi.stubEnv("VITE_API_URL", "http://server.test"); vi.stubGlobal("fetch", server); vi.stubGlobal("localStorage", { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

describe("issue 24: saving to the account", () => {
  it("edits on a slow server do not look like another device", async () => {
    const a = await app(); delay = [3000, 1500, 0];
    a.edit(project("one", 1000)); await vi.advanceTimersByTimeAsync(900); a.edit(project("two", 2000)); await vi.advanceTimersByTimeAsync(900); a.edit(project("three", 3000)); await vi.advanceTimersByTimeAsync(20000);
    expect(names()).toEqual(["three"]); expect(a.copies).toEqual([]); expect(a.states.at(-1)).toBe("saved"); expect(a.store.pendingIds()).toEqual([]);
  });
  it("a save whose answer was lost is not another device either", async () => {
    const a = await app(); lose = 1; a.edit(project("one", 1000)); await vi.advanceTimersByTimeAsync(1000); expect(a.states.at(-1)).toBe("failed"); expect(a.store.pendingIds()).toEqual(["p1"]);
    const b = await app(); b.edit(project("two", 2000)); await vi.advanceTimersByTimeAsync(5000); // after a refresh
    expect(names()).toEqual(["two"]); expect(b.copies).toEqual([]);
  });
  it("a real change from another device is kept as a copy", async () => {
    const a = await app(); a.edit(project("one", 1000)); await vi.advanceTimersByTimeAsync(1000);
    rows.set("u1/p1", { data: JSON.stringify(project("phone", 1500)), updated: 1500 }); a.edit(project("laptop", 2000)); await vi.advanceTimersByTimeAsync(5000);
    expect(names()).toEqual(["laptop", "phone (from another device)"]); expect(a.copies).toHaveLength(1); expect(a.states.at(-1)).toBe("saved");
  });
  it("a project this browser has never seen on the server is not overwritten blindly", async () => {
    rows.set("u1/p1", { data: JSON.stringify(project("phone", 1500)), updated: 1500 }); const a = await app(); a.edit(project("laptop", 2000)); await vi.advanceTimersByTimeAsync(5000);
    expect(names()).toEqual(["laptop", "phone (from another device)"]);
  });
  it("unsent edits survive when the other device saved later", async () => {
    const a = await app(); a.edit(project("one", 1000)); await vi.advanceTimersByTimeAsync(1000); down = true; a.edit(project("offline edit", 2000)); await vi.advanceTimersByTimeAsync(1000); down = false;
    rows.set("u1/p1", { data: JSON.stringify(project("phone, later", 9000)), updated: 9000 });
    const list = (await a.cloud.cloudList())!; a.cloud.seen(list, a.store.pendingIds()); const m = a.store.reconcile(list, a.store.listProjects(), a.store.pendingIds()); a.store.replaceProjects(m.list); m.push.forEach(a.sync.queueSave); await vi.advanceTimersByTimeAsync(5000);
    expect(names()).toEqual(["offline edit", "phone, later (from another device)"]);
  });
  it("a deleted project does not come back through a save that was on its way", async () => {
    const a = await app(); a.edit(project("one", 1000)); await vi.advanceTimersByTimeAsync(1000); delay = [2000]; a.edit(project("two", 2000)); await vi.advanceTimersByTimeAsync(800);
    const gone = a.sync.removeProject("p1"); await vi.advanceTimersByTimeAsync(5000); expect(await gone).toBe(true); expect(names()).toEqual([]); expect(a.store.pendingIds()).toEqual([]);
  });
  it("a delete that failed keeps unsent edits waiting", async () => {
    const a = await app(); down = true; a.edit(project("one", 1000)); const gone = a.sync.removeProject("p1"); await vi.advanceTimersByTimeAsync(100); expect(await gone).toBe(false); expect(a.store.pendingIds()).toEqual(["p1"]);
    down = false; await vi.advanceTimersByTimeAsync(2000); expect(names()).toEqual(["one"]);
  });
  it("edits that wait are sent before a delete, or the user hears it", async () => {
    const a = await app(); a.edit(project("one", 1000)); expect(await a.sync.sendNow("p1")).toBe(true); expect(names()).toEqual(["one"]); expect(a.store.pendingIds()).toEqual([]);
    down = true; a.edit(project("two", 2000)); expect(await a.sync.sendNow("p1")).toBe(false); down = false; expect(names()).toEqual(["one"]);
  });
  it("one project saved does not hide another that failed", async () => {
    const a = await app(); down = true; a.edit(project("one", 1000)); await vi.advanceTimersByTimeAsync(1000); down = false; a.edit(project("other", 1100, { id: "p2" })); await vi.advanceTimersByTimeAsync(1000);
    expect(a.states.at(-1)).toBe("failed"); await Promise.all([a.sync.retrySaves(a.store.pendingIds()), vi.advanceTimersByTimeAsync(1000)]); expect(a.states.at(-1)).toBe("saved"); expect(names()).toEqual(["one", "other"]);
  });
  it("nothing goes into the account of the next person", async () => {
    const a = await app(); a.edit(project("one", 1000)); await vi.advanceTimersByTimeAsync(1000);
    rows.set("u1/p1", { data: JSON.stringify(project("phone", 1500)), updated: 1500 }); delay = [2000]; a.edit(project("laptop", 2000)); await vi.advanceTimersByTimeAsync(1000); // the conflict answer is still on its way
    session("u2"); const { signIn } = a.cloud; vi.stubGlobal("fetch", async (u: string, o: RequestInit) => (u.endsWith("/auth/signin") ? reply(200, { token: "u2", user: { id: "u2", email: "b@example.test" } }) : server(u, o))); await signIn("b@example.test", "x"); a.store.setScope("u2"); await vi.advanceTimersByTimeAsync(10000);
    expect(names("u2")).toEqual([]); expect(a.store.listProjects("u2")).toEqual([]); expect(a.store.pendingIds("u1")).toEqual(["p1"]);
  });
  it("links of a kept copy are never followed twice, and never lost", async () => {
    const a = await app(), book = (token: string) => ({ orders: [{ id: "o" + token, state: "sent", token, key: "k" }, { id: "x", state: "sent", token: "same", key: "k" }], handins: [{ token: "h" + token, key: "k", at: 1, items: [], state: "sent" }, { token: "hsame", key: "k", at: 1, items: [], state: "sent" }] }) as unknown as P["book"];
    a.edit(project("one", 1000)); await vi.advanceTimersByTimeAsync(1000); rows.set("u1/p1", { data: JSON.stringify(project("phone", 1500, { book: book("phone"), ask: { token: "q", status: "pending" } as P["ask"] })), updated: 1500 });
    a.edit(project("laptop", 2000, { book: book("laptop"), ask: { token: "q", status: "pending" } as P["ask"] })); await vi.advanceTimersByTimeAsync(5000);
    const c = a.copies[0]; expect(c.ask).toBeUndefined(); expect(c.book!.orders.map(o => [o.state, o.token])).toEqual([["sent", "phone"], ["withdrawn", undefined]]); expect(c.book!.handins.map(h => h.token)).toEqual(["hphone"]);
  });
});
