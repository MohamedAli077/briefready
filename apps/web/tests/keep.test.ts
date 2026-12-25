import { beforeEach, describe, expect, it, vi } from "vitest";
import { clientText, guessMe, isChat, parseChat } from "../src/chat";
import { analyze } from "../src/analyze";
import { contextOf } from "../src/when";
import { fromClient } from "../src/files";
type P = import("../src/store").Project;

const mem = new Map<string, string>(); let full = false, rows: Map<string, P>, gone: Set<string>, sent: string[];
const reply = (status: number, body: unknown) => ({ ok: status < 400, status, json: async () => body }) as Response;
const project = (id: string, updated: number, more: Partial<P> = {}): P => ({ id, name: id, updated, score: 0, raw: "I need a website", me: "", exclude: [], from: "", replies: [], weights: {}, ...more });
const load = async () => { vi.resetModules(); mem.set("briefready.session.v1", JSON.stringify({ token: "t", user: { id: "u1", email: "a@b.co" } })); const store = await import("../src/store"), sync = await import("../src/sync"), cloud = await import("../src/cloud"); store.setScope("u1"); return { store, sync, cloud }; };
beforeEach(() => {
  mem.clear(); full = false; rows = new Map(); gone = new Set(); sent = [];
  vi.stubEnv("VITE_API_URL", "http://server.test");
  vi.stubGlobal("localStorage", { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => { if (full && k.includes("projects")) throw new Error("full"); mem.set(k, v); }, removeItem: (k: string) => mem.delete(k) });
  vi.stubGlobal("fetch", async (url: string, o: RequestInit = {}) => {
    const id = url.split("/projects/")[1], h = o.headers as Record<string, string>;
    if (o.method === "DELETE") { rows.delete(id); gone.add(id); return reply(200, {}); }
    if (url.endsWith("/gone")) return reply(200, [...gone]);
    if (o.method === "GET") return reply(200, [...rows.values()]);
    if (h["X-Restore"]) gone.delete(id); if (gone.has(id)) return reply(410, { detail: "deleted" });
    sent.push(id); rows.set(id, JSON.parse(String(o.body))); return reply(200, {});
  });
});
describe("a deleted project stays deleted", () => {
  it("an unchanged copy on another device is dropped, not sent back", async () => {
    const { store, cloud } = await load(); await cloud.cloudPut(project("p1", 5)); store.saveProject(project("p1", 5)); await cloud.cloudDelete("p1");
    const m = store.reconcile((await cloud.cloudList())!, store.listProjects(), store.pendingIds(), (await cloud.cloudGone())!);
    expect(m.list).toEqual([]); expect(m.push).toEqual([]);
  });
  it("work that was not sent yet is kept, and the user is told", async () => {
    const { store, sync, cloud } = await load(), told: string[] = []; sync.onKept(p => told.push(p.id));
    store.saveProject(project("p1", 5)); await cloud.cloudDelete("p1"); store.markPending("p1", true);
    const m = store.reconcile([], store.listProjects(), store.pendingIds(), ["p1"]); expect(m.push).toHaveLength(1);
    m.push.forEach(sync.queueSave); await sync.flushSaves(); expect(rows.has("p1")).toBe(true); expect(told).toEqual(["p1"]);
  });
  it("a project that the server lost without a delete is still sent back", async () => {
    const { store } = await load(); expect(store.reconcile([], [project("p1", 5)], [], ["p2"]).push).toHaveLength(1);
  });
  it("a project brought back on purpose is saved without a warning", async () => {
    const { store, sync, cloud } = await load(), told: string[] = []; sync.onKept(p => told.push(p.id)); await cloud.cloudDelete("p1");
    store.saveProject(project("p1", 9)); sync.bringBack(project("p1", 9)); await sync.flushSaves(); expect(rows.has("p1")).toBe(true); expect(told).toEqual([]);
  });
});
describe("restoring from a file says what really happened", () => {
  const file = (ps: P[]) => JSON.stringify({ app: "BriefReady", version: 1, projects: ps });
  it("a full browser restores nothing and says so", async () => {
    const { store } = await load(); full = true;
    expect(store.importProjects(file([project("a", 1)]))).toMatchObject({ restored: [], lost: 1 });
  });
  it("with 200 projects nothing is pushed out, and the rest is counted", async () => {
    const { store } = await load(); store.replaceProjects(Array.from({ length: 199 }, (_, i) => project("x" + i, 1000 + i)));
    const r = store.importProjects(file([project("old1", 1), project("old2", 9999), project("x3", 5000)]))!;
    expect(r.restored.map(p => p.id)).toEqual(["old1", "x3"]); expect(r.lost).toBe(1);
    const ids = store.listProjects().map(p => p.id); expect(ids).toHaveLength(200); expect(ids).toContain("old1"); expect(ids).toContain("x0");
  });
});
describe("a chat read from a screenshot", () => {
  const shot = "Client: I need a website with 5 pages\nMe: What is your budget?\nClient: 35000\nMe: I can do a blog for 5000 extra\nClient: Please deliver by 20 January 2027";
  it("keeps the two sides apart, without inventing days", () => {
    expect(isChat(shot)).toBe(true); const m = parseChat(shot); expect(guessMe(m)).toBe("Me"); expect(m.every(x => !x.date && !x.time)).toBe(true);
    const c = clientText(m, "Me"); expect(c.text).not.toMatch(/5000 extra/);
    const t = analyze(c.text, undefined, undefined, contextOf(m, c.spans, c.doubts) as never).reqs.filter(r => r.status === "Confirmed").map(r => r.text).join("|"); expect(t).toMatch(/35,?000/); expect(t).toMatch(/20 January 2027/); expect(t).not.toMatch(/Blog/);
  });
  it("starting with my own message still finds the client", () => expect(guessMe(parseChat("Me: Hi, what do you need?\nClient: A logo"))).toBe("Me"));
  it("an ordinary message is not taken for a chat", () => { expect(isChat("Client: Sharma Sweets, Vijayawada\nWe need a website")).toBe(false); expect(isChat("Hello\nClient: abc\nMe: def")).toBe(false); });
  it("only the client's side goes into the reply box", () => { expect(fromClient("Me: Budget?\nClient: 35000\nonly\nMe: ok")).toBe("35000\nonly"); expect(fromClient("Budget is 35000")).toBe("Budget is 35000"); });
});
