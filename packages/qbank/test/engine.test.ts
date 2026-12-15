import { describe, expect, it } from "vitest";
import {
  buildQuiz,
  computeEventStats,
  computeOverview,
  decodeShare,
  dueForReview,
  encodeShare,
  grade,
  mistakeIds,
  normalizeText,
  numericMatches,
  parseNumber,
  poolSize,
  reviewStates,
  sigfig,
  streakFrom,
  textMatches,
  type QuizConfig,
} from "../src/index.ts";
import { BANKS, bankFor, questionById } from "../src/banks/index.ts";

describe("format", () => {
  it("formats significant figures", () => {
    expect(sigfig(4200, 3)).toBe("4200");
    expect(sigfig(12345, 3)).toBe("12,300");
    expect(sigfig(0.012345, 3)).toBe("0.0123");
    expect(sigfig(3.14159, 3)).toBe("3.14");
    expect(sigfig(6.02e23, 3)).toBe("6.02 × 10²³");
    expect(sigfig(1.6e-19, 2)).toBe("1.6 × 10⁻¹⁹");
    expect(sigfig(9.999e6, 3)).toBe("1 × 10⁷");
    expect(sigfig(0, 3)).toBe("0");
    expect(sigfig(-12.5, 3)).toBe("-12.5");
  });
  it("parses typed numbers", () => {
    expect(parseNumber("4.2e5")).toBe(420000);
    expect(parseNumber("4.2 x 10^5")).toBeCloseTo(420000);
    expect(parseNumber("4.2 × 10⁵")).toBeCloseTo(420000);
    expect(parseNumber("6.02×10²³")).toBeCloseTo(6.02e23, -20);
    expect(parseNumber("1.6 × 10⁻¹⁹ C")).toBeCloseTo(1.6e-19, 25);
    expect(parseNumber("420,000")).toBe(420000);
    expect(parseNumber("1/4")).toBe(0.25);
    expect(parseNumber("−3.5 V")).toBe(-3.5);
    expect(parseNumber(".5")).toBe(0.5);
    expect(parseNumber("abc")).toBeNaN();
  });
  it("matches with tolerance", () => {
    expect(numericMatches("4.21", 4.2, 0.02)).toBe(true);
    expect(numericMatches("4.4", 4.2, 0.02)).toBe(false);
    expect(numericMatches("0", 0, 0.01)).toBe(true);
  });
  it("normalizes text answers", () => {
    expect(normalizeText("  The Alveoli! ")).toBe("alveoli");
    expect(textMatches("alveolus", ["Alveoli", "alveolus"])).toBe(true);
    expect(textMatches("Type II pneumocytes", ["type II pneumocyte"])).toBe(true);
    expect(textMatches("Kupffer", ["Kupffer cells"])).toBe(false);
    expect(textMatches("", ["x"])).toBe(false);
  });
});

describe("quiz builder", () => {
  const base: QuizConfig = { events: ["anatomy-physiology"], topics: [], count: 20, level: 3, format: "mc", seed: 12345 };

  it("is reproducible from the seed", () => {
    const a = buildQuiz(BANKS, base);
    const b = buildQuiz(BANKS, base);
    expect(a.map((x) => x.qid)).toEqual(b.map((x) => x.qid));
    expect(a.map((x) => x.choices)).toEqual(b.map((x) => x.choices));
    expect(buildQuiz(BANKS, { ...base, seed: 999 }).map((x) => x.qid)).not.toEqual(a.map((x) => x.qid));
  });

  it("respects topic and level filters", () => {
    const q = buildQuiz(BANKS, { ...base, topics: ["anatomy-physiology:resp-gas"], count: 50 });
    expect(q.length).toBeGreaterThan(0);
    expect(q.every((x) => x.topic === "resp-gas")).toBe(true);
    const reg = buildQuiz(BANKS, { ...base, level: 1, count: 500 });
    expect(reg.some((x) => x.topic === "resp-control")).toBe(false);
  });

  it("never repeats a question in one quiz", () => {
    const q = buildQuiz(BANKS, { ...base, count: 500 });
    expect(new Set(q.map((x) => x.qid)).size).toBe(q.length);
  });

  it("grades every presented item correctly with its own answer", () => {
    for (const fmt of ["mc", "mixed"] as const) {
      const q = buildQuiz(BANKS, { ...base, count: 300, format: fmt });
      for (const item of q) {
        if (item.kind === "choice") {
          expect(grade(item, { choice: item.answer![0] })).toBe(true);
          const wrong = item.choices!.findIndex((_, i) => i !== item.answer![0]);
          expect(grade(item, { choice: wrong })).toBe(false);
        } else if (item.kind === "multi") {
          expect(grade(item, { multi: item.answer })).toBe(true);
        } else if (item.kind === "numeric") {
          expect(grade(item, { text: String(item.numeric!.value) })).toBe(true);
        } else {
          expect(grade(item, { text: item.accept![0] })).toBe(true);
        }
      }
    }
  });

  it("counts the pool", () => {
    const p = poolSize(BANKS, { ...base });
    expect(p.authored).toBe(bankFor("anatomy-physiology")!.questions.length);
  });
});

describe("share codes", () => {
  it("round-trips", () => {
    const t = { events: ["anatomy-physiology"], topics: ["anatomy-physiology:resp-gas"], count: 15, level: 2 as const, format: "mixed" as const, seed: 4242, minutes: 20, title: "Week 3 quiz" };
    const back = decodeShare(encodeShare(t));
    expect(back).toMatchObject(t);
    expect(decodeShare("not-a-code")).toBeNull();
  });
});

describe("stats", () => {
  const day = 86_400_000;
  const now = new Date(2026, 11, 9, 12).getTime();
  it("computes streaks", () => {
    expect(streakFrom([now, now - day, now - 2 * day], now)).toBe(3);
    expect(streakFrom([now - day, now - 2 * day], now)).toBe(2);
    expect(streakFrom([now - 3 * day], now)).toBe(0);
  });
  it("tracks mistakes by latest answer", () => {
    const rows = [
      { event: "e", topic: "t", qid: "a", correct: false, at: 1 },
      { event: "e", topic: "t", qid: "a", correct: true, at: 2 },
      { event: "e", topic: "t", qid: "b", correct: true, at: 1 },
      { event: "e", topic: "t", qid: "b", correct: false, at: 3 },
    ];
    expect(mistakeIds(rows)).toEqual(["b"]);
  });
  it("schedules spaced review with Leitner boxes", () => {
    const D = 86_400_000;
    const t0 = 1_700_000_000_000;
    const row = (qid: string, correct: boolean, at: number) => ({ event: "e", topic: "t", qid, correct, at });
    const rows = [
      row("missed", true, t0),
      row("missed", false, t0 + 2 * D), // wrong → box 0, due at once
      row("known", true, t0), // box 1, due t0+1d
      row("known", true, t0 + 1 * D), // due → box 2, due +3d
      row("known", true, t0 + 1 * D + 1000), // early: no promotion
      row("fresh", true, t0 + 4 * D), // box 1, due t0+5d
    ];
    const states = Object.fromEntries(reviewStates(rows).map((s) => [s.qid, s]));
    expect(states.missed!.box).toBe(0);
    expect(states.known!.box).toBe(2);
    expect(states.known!.dueAt).toBe(t0 + 1 * D + 1000 + 3 * D);
    expect(dueForReview(rows, t0 + 4.5 * D)).toEqual(["missed", "known"]);
    expect(dueForReview(rows, t0 + 5 * D)).toEqual(["missed", "fresh", "known"]); // lower box (weaker) first
    expect(dueForReview(rows, t0 + 2 * D)).toEqual(["missed"]);
  });
  it("computes per-event and overview stats", () => {
    const bank = bankFor("anatomy-physiology")!;
    const answers = [
      { event: bank.event, topic: "resp-gas", qid: "x1", correct: true, at: now },
      { event: bank.event, topic: "resp-gas", qid: "x2", correct: false, at: now },
      { event: bank.event, topic: "resp-gas", qid: "x3", correct: false, at: now },
    ];
    const s = computeEventStats(bank, [{ id: "r", events: [bank.event], mode: "test", total: 3, score: 1, finishedAt: now }], answers, now);
    expect(s.answered).toBe(3);
    expect(s.bestTestPct).toBe(33);
    expect(s.weakest[0]?.topic).toBe("resp-gas");
    expect(s.byGroup.find((g) => g.group === "Respiratory system")?.answered).toBe(3);
    const o = computeOverview(answers, [{ event: "codebusters", correct: true, at: now - day }], now);
    expect(o.answered).toBe(4);
    expect(o.streakDays).toBe(2);
    expect(o.today).toBe(3);
  });
});

describe("question lookup", () => {
  it("finds authored questions by id", () => {
    const q = bankFor("anatomy-physiology")!.questions[0]!;
    expect(questionById(q.id)).toBe(q);
  });
});
