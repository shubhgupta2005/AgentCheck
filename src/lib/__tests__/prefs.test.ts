import { describe, expect, it } from "vitest";
import { togglePref } from "../use-job-prefs";

describe("togglePref", () => {
  const empty = { saved: [], hidden: [] };

  it("adds and removes a saved job", () => {
    const a = togglePref(empty, "saved", "j1");
    expect(a).toEqual({ next: { saved: ["j1"], hidden: [] }, nowOn: true });
    expect(togglePref(a.next, "saved", "j1")).toEqual({ next: empty, nowOn: false });
  });

  it("keeps a job in at most one list", () => {
    const saved = togglePref(empty, "saved", "j1").next;
    expect(togglePref(saved, "hidden", "j1").next).toEqual({ saved: [], hidden: ["j1"] });
  });

  it("leaves other jobs alone", () => {
    const p = { saved: ["a", "b"], hidden: ["c"] };
    expect(togglePref(p, "hidden", "a").next).toEqual({ saved: ["b"], hidden: ["c", "a"] });
  });
});
