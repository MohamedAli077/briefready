import { beforeEach, describe, expect, it, vi } from "vitest";

const store = new Map<string, string>();
vi.stubGlobal("localStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
const call = vi.fn();
vi.mock("../src/cloud", () => ({ call: (...a: unknown[]) => call(...a) }));
import { closeLink, closingNow, onClosed, resetClosing, retryClosing } from "../src/closing";

const link = { kind: "approvals" as const, token: "t1", key: "k1", pid: "p1", asked: true };
const says = (status: string) => ({ ok: true, data: { ok: status === "withdrawn", status } });
const down = { ok: false, status: 0, error: "off" };
beforeEach(() => { store.clear(); call.mockReset(); resetClosing(); onClosed(() => false); });

describe("cancelling a link", () => {
  it("counts only when the server says so", async () => { call.mockResolvedValue(says("withdrawn")); expect(await closeLink(link)).toBe("closed"); expect(closingNow()).toEqual([]); expect(store.size).toBe(0); });
  it("without internet it stays unsure, also after a reload, and can be tried again", async () => {
    call.mockResolvedValue(down); expect(await closeLink(link)).toBe("unsure"); expect(closingNow()).toMatchObject([{ token: "t1", state: "unsure" }]);
    resetClosing(); expect(closingNow()).toMatchObject([{ token: "t1", state: "unsure", pid: "p1" }]);
    call.mockResolvedValue(says("withdrawn")); await retryClosing("p1"); expect(closingNow()).toEqual([]);
  });
  it("a server error is not a cancellation", async () => { call.mockResolvedValue({ ok: false, status: 500, error: "x" }); expect(await closeLink(link)).toBe("unsure"); });
  it("a refused key is not a cancellation", async () => { call.mockResolvedValue(says("refused")); expect(await closeLink(link)).toBe("unsure"); });
  it("a link the server never heard of is closed", async () => { call.mockResolvedValue(says("gone")); expect(await closeLink(link)).toBe("closed"); });
  it.each(["yes", "no", "change", "partial"])("the client was faster with “%s”", async s => { call.mockResolvedValue(says(s)); expect(await closeLink(link)).toBe("answered"); });
  it("two presses are one request", async () => { let go = (_: unknown) => {}; call.mockReturnValue(new Promise(r => { go = r; })); const a = closeLink(link), b = closeLink(link); expect(closingNow()).toMatchObject([{ state: "busy" }]); go(says("withdrawn")); expect(await a).toBe("closed"); expect(await b).toBe("closed"); expect(call).toHaveBeenCalledTimes(1); });
  it("an older server that only says no is asked for the link itself", async () => { call.mockResolvedValueOnce({ ok: true, data: { ok: false } }).mockResolvedValueOnce({ ok: true, data: { status: "yes" } }); expect(await closeLink(link)).toBe("answered"); });
  it("an answer to a replaced link of a closed project waits for that project", async () => {
    call.mockResolvedValue(says("yes")); await closeLink({ ...link, asked: false }); expect(closingNow()).toMatchObject([{ late: true, pid: "p1" }]);
    call.mockClear(); await retryClosing("other"); expect(call).not.toHaveBeenCalled();
    onClosed(c => c.pid === "p1"); await retryClosing("p1"); expect(call).toHaveBeenCalledTimes(1); expect(closingNow()).toEqual([]);
  });
});
