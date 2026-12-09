import { describe, expect, it } from "vitest";
import { checkKey, gradeKeyItem, gradeSheet, parseKey, type AnswerKey } from "../src/index.ts";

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
  it("matches written answers that list parts with different joiners", () => {
    const i = { n: "39", t: "text" as const, a: ["soft palate & uvula; epiglottis"], p: 3 };
    expect(gradeKeyItem(i, "soft palate and uvula, epiglottis").status).toBe("right");
    expect(gradeKeyItem(i, "uvula").status).toBe("wrong");
  });
  it("lets a wrong text or number answer be credited by hand, but not multiple choice", () => {
    const t = { n: "17", t: "text" as const, a: ["Haldane effect"], p: 2 };
    expect(gradeKeyItem(t, "Haldane's effect", 2)).toMatchObject({ status: "right", earned: 2 });
    expect(gradeKeyItem(t, "Bohr effect", 1)).toMatchObject({ status: "partial", earned: 1 });
    expect(gradeKeyItem(t, "Haldane effect", 0)).toMatchObject({ status: "right", earned: 2 });
    expect(gradeKeyItem({ n: "1", t: "mc", a: ["A"] }, "B", 1).status).toBe("wrong");
  });
  it("parses the compact key format", () => {
    const key = parseKey(
      { test: "t", minutes: 50 },
      `# a comment
       ## Respiratory
       1 A o3
       2 B/C 2pt
       3 multi ACD o5
       ## Digestive
       4 tf F
       5 num tol0.05 | 3.2e5
       6 text 2pt | Haldane effect | Haldane
       7 fr 3pt | bronchospasm, inflammation, mucus // any three`,
    );
    expect(key.sections).toEqual([
      { title: "Respiratory", start: "1" },
      { title: "Digestive", start: "4" },
    ]);
    expect(key.items).toEqual([
      { n: "1", t: "mc", a: ["A"], o: 3 },
      { n: "2", t: "mc", a: ["B", "C"], p: 2 },
      { n: "3", t: "multi", a: ["ACD"], o: 5 },
      { n: "4", t: "tf", a: ["F"] },
      { n: "5", t: "num", a: ["3.2e5"], tol: 0.05 },
      { n: "6", t: "text", a: ["Haldane effect", "Haldane"], p: 2 },
      { n: "7", t: "fr", a: ["bronchospasm, inflammation, mucus"], p: 3, k: "any three" },
    ]);
    expect(() => parseKey({ test: "t", minutes: 50 }, "1 E")).toThrow(/outside/);
  });
  it("finds problems in a key", () => {
    expect(checkKey({ test: "t", minutes: 50, items: [{ n: "1", t: "mc", a: ["E"] }, { n: "1", t: "tf", a: ["Yes"] }] })).toHaveLength(3);
    expect(checkKey({ test: "t", minutes: 50, items: [{ n: "1", t: "mc", a: ["E"], o: 5 }] })).toEqual([]);
  });
});
