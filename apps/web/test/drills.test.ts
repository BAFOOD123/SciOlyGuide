import { describe, expect, it } from "vitest";
import { POWDERS, POWDER_TESTS, contradictions } from "../src/lib/drills/powders";
import { makeOutbreak, oddsRatio, relativeRisk } from "../src/lib/drills/outbreak";
import { CODON_TABLE, makeMutation, makeTranslation, parseProtein, sameProtein, translate, translateCodon } from "../src/lib/drills/genetics";
import { formatOhms, makeResistor, parseOhms, COLORS } from "../src/lib/drills/resistors";

describe("powders", () => {
  it("has the 15 powders, each with every test", () => {
    expect(POWDERS).toHaveLength(15);
    for (const p of POWDERS) for (const t of POWDER_TESTS) expect(p.results[t.id]).toBeTruthy();
  });
  it("matches the classic distinguishing results", () => {
    const by = (n: string) => POWDERS.find((p) => p.name === n)!;
    expect(by("Cornstarch").results.iodine).toMatch(/blue-black/);
    expect(by("Glucose").results.benedicts).toMatch(/positive/);
    expect(by("Sucrose").results.benedicts).toMatch(/negative/);
    expect(by("Lithium chloride").results.flame).toMatch(/Crimson/);
    expect(by("Potassium chloride").results.flame).toMatch(/Lilac/);
    expect(by("Boric acid").results.flame).toMatch(/green/);
    for (const n of ["Sodium hydrogen carbonate", "Sodium carbonate", "Calcium carbonate"]) expect(by(n).results.hcl).toMatch(/Fizzes/);
    expect(POWDERS.filter((p) => /Fizzes/.test(p.results.hcl))).toHaveLength(3);
    expect(contradictions(by("Sodium chloride"), by("Lithium chloride"), ["flame", "hcl"])).toEqual(["flame"]);
  });
});

describe("outbreak tables", () => {
  it("are consistent and the culprit has the highest risk", () => {
    for (let s = 1; s <= 300; s++) {
      const o = makeOutbreak(s);
      for (const r of o.rows) {
        expect(r.a + r.b + r.c + r.d).toBe(o.guests);
        expect(r.a + r.c).toBe(o.ill);
        expect(Math.min(r.a, r.b, r.c, r.d)).toBeGreaterThan(0);
      }
      const best = o.rows.reduce((m, r) => (relativeRisk(r) > relativeRisk(m) ? r : m));
      expect(best.food).toBe(o.culprit);
    }
  });
  it("computes RR and OR from the 2x2 table", () => {
    const r = { food: "x", a: 30, b: 10, c: 5, d: 55 };
    expect(relativeRisk(r)).toBeCloseTo(0.75 / (5 / 60));
    expect(oddsRatio(r)).toBeCloseTo((30 * 55) / (10 * 5));
  });
});

describe("genetic code", () => {
  it("uses the standard table", () => {
    expect(CODON_TABLE).toHaveLength(64);
    expect(translateCodon("AUG")).toBe("M");
    expect(translateCodon("UGG")).toBe("W");
    expect(["UAA", "UAG", "UGA"].map(translateCodon)).toEqual(["*", "*", "*"]);
    expect(translateCodon("AGA")).toBe("R");
    expect(translateCodon("CAU")).toBe("H");
    expect(translateCodon("GGG")).toBe("G");
    expect(translateCodon("UUA")).toBe("L");
    expect(CODON_TABLE.filter((c) => c.aa === "L")).toHaveLength(6);
    expect(CODON_TABLE.filter((c) => c.aa === "S")).toHaveLength(6);
    expect(CODON_TABLE.filter((c) => c.aa === "R")).toHaveLength(6);
  });
  it("builds consistent translation tasks for every strand view", () => {
    for (let s = 1; s <= 200; s++) {
      for (const view of ["coding", "template-3to5", "template-5to3"] as const) {
        const t = makeTranslation(s, view);
        expect(t.protein[0]).toBe("M");
        expect(t.protein.endsWith("*")).toBe(true);
        expect(translate(t.mrna)).toBe(t.protein);
        const comp = (x: string) => x.replace(/[ACGT]/g, (b) => ({ A: "T", T: "A", G: "C", C: "G" })[b]!);
        const coding = view === "coding" ? t.shown : view === "template-3to5" ? comp(t.shown) : comp([...t.shown].reverse().join(""));
        expect(coding.replace(/T/g, "U")).toBe(t.mrna);
      }
    }
  });
  it("reads one- and three-letter proteins", () => {
    expect(parseProtein("Met-Lys-Val-Stop")).toBe("MKV*");
    expect(parseProtein("met lys val")).toBe("MKV");
    expect(parseProtein("mkv*")).toBe("MKV*");
    expect(sameProtein("Met-Lys-Val", "MKV*")).toBe(true);
    expect(sameProtein("MKI", "MKV*")).toBe(false);
  });
  it("labels mutations correctly", () => {
    for (let s = 1; s <= 200; s++) {
      const m = makeMutation(s);
      if (m.kind === "frameshift") expect(Math.abs(m.mutated.length - m.original.length)).toBe(1);
      else {
        expect(m.mutated.length).toBe(m.original.length);
        const p0 = translate(m.original.replace(/T/g, "U"));
        const p1 = translate(m.mutated.replace(/T/g, "U"));
        if (m.kind === "silent") expect(p1).toBe(p0);
        else expect(p1).not.toBe(p0);
        if (m.kind === "nonsense") expect(p1.length).toBeLessThan(p0.length);
      }
    }
  });
});

describe("resistor colors", () => {
  it("decodes generated resistors from their bands", () => {
    for (let s = 1; s <= 300; s++) {
      for (const five of [false, true]) {
        const r = makeResistor(s, five);
        const digits = r.bands.slice(0, five ? 3 : 2).map((b) => COLORS[b]!.digit!);
        const exp = COLORS[r.bands[five ? 3 : 2]!]!.exp!;
        expect(Number(digits.join("")) * 10 ** exp).toBeCloseTo(r.ohms, 6);
        expect(COLORS[r.bands.at(-1)!]!.tol).toBe(r.tol);
      }
    }
  });
  it("parses typed values", () => {
    expect(parseOhms("4.7k")).toBe(4700);
    expect(parseOhms("4k7")).toBe(4700);
    expect(parseOhms("4.7 kΩ")).toBe(4700);
    expect(parseOhms("2M2")).toBe(2_200_000);
    expect(parseOhms("470R")).toBe(470);
    expect(parseOhms("100 ohms")).toBe(100);
    expect(parseOhms("0.47")).toBe(0.47);
    expect(parseOhms("abc")).toBeNaN();
    expect(formatOhms(4700)).toBe("4.7 kΩ");
    expect(formatOhms(2_200_000)).toBe("2.2 MΩ");
    expect(formatOhms(4.7)).toBe("4.7 Ω");
  });
});
