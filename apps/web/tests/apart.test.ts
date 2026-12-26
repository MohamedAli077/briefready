import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { analyzeRemote, checkMeaning } from "../src/api";
import { setApart } from "../src/apart";
import { answerLink, createLink, linkUrl, readLink } from "../src/approval/links";
import { answerAsk, askUrl, createAsk, readAsk } from "../src/asks/links";
import { readFile } from "../src/files";
import { transcribe } from "../src/voice";
import { call } from "../src/cloud";
import { closeLink } from "../src/closing";
import { clearDemoLinks, isDemoLink } from "../src/demolinks";
import { importProjects } from "../src/store";
import { demoProjects } from "../src/workspace";

// The tests pass with and without an API address in the settings.
vi.mock("../src/api", async real => ({ ...(await real<object>()), API_URL: "http://server.test" }));
const store = new Map<string, string>(); let full = false;
beforeEach(() => { store.clear(); full = false; vi.stubGlobal("localStorage", { getItem: (k: string) => store.get(k) ?? null, removeItem: (k: string) => void store.delete(k), setItem: (k: string, v: string) => { if (full) throw new Error("full"); store.set(k, v); } }); });
afterEach(() => { setApart(false); vi.unstubAllGlobals(); });
describe("the demo stays in this browser", () => {
  it("nothing in it reaches the server", async () => {
    const f = vi.fn(); vi.stubGlobal("fetch", f); setApart(true);
    expect(await createAsk({ sender: "", project: "", lang: "en", questions: [], own: [] })).toMatchObject({ ok: true });
    expect(await createLink({} as never)).toHaveProperty("token");
    expect(await analyzeRemote("Hello there", 5)).toBeNull(); expect(await checkMeaning("x", [{ id: "a", text: "b", quote: "c", start: 0 }])).toBeNull();
    expect(await readFile(new File(["x"], "a.pdf"))).toHaveProperty("error"); expect(await transcribe(new Blob(["x"]), "a.ogg")).toHaveProperty("error");
    expect(f).not.toHaveBeenCalled();
  });
  it("a question link goes there and back in this browser", async () => {
    const f = vi.fn(); vi.stubGlobal("fetch", f); setApart(true); clearDemoLinks();
    const r = await createAsk({ sender: "Ali", project: "P", lang: "en", questions: [{ id: "Q-pages", text: "How many pages?" }] as never, own: [] }); if (!r.ok) throw new Error(r.error);
    setApart(false); // the client's page is another tab, which knows nothing about the demo
    const { token, key } = r.data; expect(token).toMatch(/^[0-9a-f]{32}$/); expect(isDemoLink(token)).toBe(true);
    expect(await readAsk(token)).toMatchObject({ ok: true, data: { status: "pending", payload: { sender: "Ali" } } });
    const given = [{ id: "Q-pages", picks: [], text: "Five", unsure: false }];
    expect(await answerAsk(token, { name: "Priya", lang: "en", answers: given })).toMatchObject({ ok: true }); expect(await answerAsk(token, { name: "Priya", lang: "en", answers: given })).toMatchObject({ ok: false, status: 409 });
    expect((await readAsk(token) as { data: object }).data).not.toHaveProperty("answers"); expect(await readAsk(token, key)).toMatchObject({ data: { status: "done", name: "Priya", answers: given } });
    expect(f).not.toHaveBeenCalled();
  });
  it("an approval link: the first answer counts, a replaced one stops, and only one offer gets the yes", async () => {
    const f = vi.fn(); vi.stubGlobal("fetch", f); setApart(true); clearDemoLinks();
    const make = async (old?: { token: string; key: string }, g = "") => await createLink({ project: "P" } as never, old, g) as { token: string; key: string };
    const a = await make(), b = await make(a); expect(await readLink(a.token)).toMatchObject({ status: "withdrawn", payload: null });
    expect(await answerLink(b.token, "yes", "Meera")).toMatchObject({ status: "yes", name: "Meera" }); expect(await answerLink(b.token, "change", "Meera", "No wait")).toMatchObject({ status: "yes" });
    expect(await make(b)).toHaveProperty("error");
    const c = await make(undefined, "g"), d = await make(undefined, "g"); await answerLink(c.token, "yes", "Meera"); expect(await readLink(d.token)).toMatchObject({ status: "withdrawn" }); expect(await make(undefined, "g")).toHaveProperty("error");
    const e = await make(); expect(await closeLink({ kind: "approvals", token: e.token, key: e.key, pid: "x", asked: true })).toBe("closed");
    clearDemoLinks(); expect(await readLink(e.token)).toBeNull(); expect(f).not.toHaveBeenCalled();
  });
  it("a link that could not be stored is not handed out", async () => {
    setApart(true); await createLink({ project: "P" } as never); full = true;
    expect(await createLink({ project: "P" } as never)).toHaveProperty("error"); expect(await createAsk({ sender: "", project: "", lang: "en", questions: [], own: [] })).toMatchObject({ ok: false });
  });
  it("a demo link opens at this address, a real one at the public address", () => {
    vi.stubEnv("VITE_PUBLIC_URL", "https://public.test"); vi.stubGlobal("location", { origin: "http://here.test", hostname: "here.test" });
    const demo = "de30de30de30" + "0".repeat(20), real = "a".repeat(32);
    expect(linkUrl(demo)).toBe("http://here.test/#a/" + demo); expect(askUrl(demo)).toBe("http://here.test/#q/" + demo); expect(linkUrl(real)).toBe("https://public.test/#a/" + real); expect(askUrl(real)).toBe("https://public.test/#q/" + real); vi.unstubAllEnvs();
  });
  // services/api/tests/test_demo_rules.py runs the same list against the real server.
  const rules = JSON.parse(readFileSync("tests/link-rules.json", "utf8"));
  it.each(rules.approvals.map((r: { on: string; send: object }, i: number) => [i, r.on, JSON.stringify(r.send), r]))("same rules as the server, %i: %s %s", async (_i, _on, _s, r: any) => {
    setApart(true); const l = await createLink(rules[r.on]) as { token: string }, got = await call<object>("POST", `/approvals/${l.token}/answer`, r.send);
    if (typeof r.want === "number") { expect(got).toMatchObject({ ok: false, status: r.want }); expect(await readLink(l.token)).toMatchObject({ status: "pending", name: null }); } else expect(got).toMatchObject({ ok: true, data: r.want });
  });
  it.each(rules.asks.map((r: { send: object }, i: number) => [i, JSON.stringify(r.send), r]))("same rules for answers, %i: %s", async (_i, _s, r: any) => {
    setApart(true); const l = await createAsk({ sender: "", project: "P", lang: "en", questions: [{ id: "q", text: "How many pages?" }] as never, own: [] }); if (!l.ok) throw new Error(l.error);
    const got = await answerAsk(l.data.token, { name: "Priya", ...(r.lang === null ? {} : { lang: r.lang ?? "en" }), answers: r.send } as never);
    if (typeof r.want === "number") { expect(got).toMatchObject({ ok: false, status: r.want }); expect(await readAsk(l.data.token)).toMatchObject({ data: { status: "pending" } }); } else expect(await readAsk(l.data.token, l.data.key)).toMatchObject({ data: { status: "done", answers: r.want, lang: r.wantLang ?? "en" } });
  });
  it("a real link still goes to the server", async () => {
    const f = vi.fn(async () => new Response("{}", { status: 404 })); vi.stubGlobal("fetch", f); await readLink("a".repeat(32)); expect(f).toHaveBeenCalledTimes(1);
  });
  it("a downloaded demo project never joins real ones", () => {
    const r = importProjects(JSON.stringify({ projects: demoProjects().slice(0, 2) }))!; expect(r).toMatchObject({ restored: [], demo: 2 });
  });
});
