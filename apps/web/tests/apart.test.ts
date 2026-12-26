import { afterEach, describe, expect, it, vi } from "vitest";
import { analyzeRemote, checkMeaning } from "../src/api";
import { APART, setApart } from "../src/apart";
import { createLink } from "../src/approval/links";
import { createAsk } from "../src/asks/links";
import { readFile } from "../src/files";
import { transcribe } from "../src/voice";
import { importProjects } from "../src/store";
import { demoProjects } from "../src/workspace";

afterEach(() => { setApart(false); vi.unstubAllGlobals(); });
describe("the demo stays in this browser", () => {
  it("nothing in it reaches the server", async () => {
    const f = vi.fn(); vi.stubGlobal("fetch", f); setApart(true);
    expect(await createAsk({ sender: "", project: "", lang: "en", questions: [], own: [] })).toMatchObject({ ok: false, error: APART });
    expect(await createLink({} as never)).toEqual({ error: APART });
    expect(await analyzeRemote("Hello there", 5)).toBeNull(); expect(await checkMeaning("x", [{ id: "a", text: "b", quote: "c", start: 0 }])).toBeNull();
    expect(await readFile(new File(["x"], "a.pdf"))).toHaveProperty("error"); expect(await transcribe(new Blob(["x"]), "a.ogg")).toHaveProperty("error");
    expect(f).not.toHaveBeenCalled();
  });
  it("a downloaded demo project never joins real ones", () => {
    const r = importProjects(JSON.stringify({ projects: demoProjects().slice(0, 2) }))!; expect(r).toMatchObject({ restored: [], demo: 2 });
  });
});
