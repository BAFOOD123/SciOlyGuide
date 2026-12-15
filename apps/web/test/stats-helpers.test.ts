import { describe, expect, it } from "vitest";
import { streaks } from "../src/lib/streaks";
import { accTone, pct, toCsv } from "../src/components/stats/bits";

describe("streaks", () => {
  it("counts a run ending today", () => {
    expect(streaks(new Set([8, 9, 10]), 10)).toEqual({ streak: 3, best: 3 });
  });
  it("keeps a run alive until the end of the next day", () => {
    expect(streaks(new Set([7, 8, 9]), 10)).toEqual({ streak: 3, best: 3 });
  });
  it("breaks after a full missed day but remembers the best run", () => {
    expect(streaks(new Set([1, 2, 3, 4, 7, 8]), 10)).toEqual({ streak: 0, best: 4 });
  });
  it("handles no activity", () => {
    expect(streaks(new Set(), 10)).toEqual({ streak: 0, best: 0 });
  });
});

describe("toCsv", () => {
  it("quotes cells and doubles quotes", () => {
    expect(toCsv([["a", 'say "hi"', 3, null]])).toBe('"a","say ""hi""","3",""');
  });
  it("neutralises spreadsheet formulas in text", () => {
    expect(toCsv([["=HYPERLINK(1)", "+1", "-x", "@me", "ok"]])).toBe(`"'=HYPERLINK(1)","'+1","'-x","'@me","ok"`);
  });
  it("leaves numbers alone", () => {
    expect(toCsv([[-5, 0]])).toBe('"-5","0"');
  });
});

describe("pct / accTone", () => {
  it("rounds and handles zero", () => {
    expect(pct(2, 3)).toBe(67);
    expect(pct(0, 0)).toBeNull();
  });
  it("bands accuracy", () => {
    expect(accTone(80)).toContain("emerald");
    expect(accTone(60)).toContain("amber");
    expect(accTone(10)).toContain("red");
  });
});
