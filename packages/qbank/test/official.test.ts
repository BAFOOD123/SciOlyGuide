import { describe, expect, it } from "vitest";
import { checkKey, gradeKeyItem, gradeSheet, type AnswerKey } from "../src/index.ts";

describe("official answer sheets", () => {
  it("grades multiple choice, including keys that accept two letters", () => {
    expect(gradeKeyItem({ n: "1", t: "mc", a: ["B"] }, "b").status).toBe("right");
    expect(gradeKeyItem({ n: "1", t: "mc", a: ["B"] }, "C").status).toBe("wrong");
    expect(gradeKeyItem({ n: "1", t: "mc", a: ["B", "D"] }, "D").status).toBe("right");
    expect(gradeKeyItem({ n: "1", t: "mc", a: ["B"] }, "BC").status).toBe("wrong");
    expect(gradeKeyItem({ n: "1", t: "mc", a: ["B"] }, "").status).toBe("blank");
  });
  it("needs the exact set for select-all-that-apply", () => {
    const i = { n: "2", t: "multi" as const, a: ["ACD"], o: 5 };
    expect(gradeKeyItem(i, "DCA").status).toBe("right");
    expect(gradeKeyItem(i, "AC").status).toBe("wrong");
  });
  it("grades true/false, numbers with tolerance and text", () => {
    expect(gradeKeyItem({ n: "3", t: "tf", a: ["T"] }, "true").status).toBe("right");
    expect(gradeKeyItem({ n: "3", t: "tf", a: ["T"] }, "F").status).toBe("wrong");
    expect(gradeKeyItem({ n: "4", t: "num", a: ["9.81"] }, "9.8 m/s^2").status).toBe("right");
    expect(gradeKeyItem({ n: "4", t: "num", a: ["9.81"], tol: 0.001 }, "9.8").status).toBe("wrong");
    expect(gradeKeyItem({ n: "4", t: "num", a: ["6.02e23"] }, "6.02 x 10^23").status).toBe("right");
    expect(gradeKeyItem({ n: "5", t: "text", a: ["alveoli", "alveolus"] }, "Alveolus").status).toBe("right");
    expect(gradeKeyItem({ n: "5", t: "text", a: ["alveoli"] }, "bronchi").status).toBe("wrong");
  });
  it("leaves free response to a self-mark and clamps it", () => {
    const i = { n: "6", t: "fr" as const, a: ["Surfactant lowers surface tension"], p: 3 };
    expect(gradeKeyItem(i, "it lowers tension").status).toBe("self");
    expect(gradeKeyItem(i, "x", 2)).toMatchObject({ status: "partial", earned: 2, max: 3 });
    expect(gradeKeyItem(i, "x", 9)).toMatchObject({ status: "right", earned: 3 });
  });
  it("totals a sheet with points", () => {
    const key: AnswerKey = { test: "t", minutes: 50, items: [{ n: "1", t: "mc", a: ["A"], p: 2 }, { n: "2", t: "tf", a: ["F"] }, { n: "3", t: "fr", a: ["x"], p: 4 }] };
    const r = gradeSheet(key, { "1": "A", "2": "T", "3": "something" });
    expect(r).toMatchObject({ earned: 2, max: 7, pending: 1 });
    expect(gradeSheet(key, { "1": "A", "3": "y" }, { "3": 4 })).toMatchObject({ earned: 6, pending: 0 });
  });
  it("finds problems in a key", () => {
    expect(checkKey({ test: "t", minutes: 50, items: [{ n: "1", t: "mc", a: ["E"] }, { n: "1", t: "tf", a: ["Yes"] }] })).toHaveLength(3);
    expect(checkKey({ test: "t", minutes: 50, items: [{ n: "1", t: "mc", a: ["E"], o: 5 }] })).toEqual([]);
  });
});
