import { describe, expect, it } from "vitest";
import { appHash, parseRoute, projectHash } from "../src/route";

describe("the small tabs have an address, so Back returns to them", () => {
  it("names a tab that is not the first one", () => {
    expect(projectHash("ab-1", "3", "brief")).toBe("#p/ab-1/3/brief");
    expect(parseRoute("#p/ab-1/3/brief")).toEqual({ id: "ab-1", step: "3", part: "brief" });
    expect(appHash("#p/ab-1/2/send")).toBe("#p/ab-1/2/send");
  });
  it("keeps the short address for the first tab and for the score", () => {
    expect(projectHash("ab-1", "3", "card")).toBe("#p/ab-1/3");
    expect(projectHash("ab-1", "score", undefined)).toBe("#p/ab-1/score");
    expect(parseRoute("#p/ab-1/3")).toEqual({ id: "ab-1", step: "3" });
  });
  it("does not accept a tab of another step or an unknown one", () => {
    for (const h of ["#p/ab-1/3/reply", "#p/ab-1/1/nothing", "#p/ab-1/score/send", "#p/ab-1/3/"]) expect(parseRoute(h)).toBeNull();
  });
});
