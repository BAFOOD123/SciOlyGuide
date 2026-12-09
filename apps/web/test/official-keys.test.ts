import { checkKey, itemPoints } from "@sciolyguide/qbank";
import { describe, expect, it } from "vitest";
import { ALL_KEYS } from "../src/lib/official-keys/index";
import { RAW_OFFICIAL_TESTS } from "../src/lib/official-tests.generated";

const byId = new Map(RAW_OFFICIAL_TESTS.map((t) => [t.i, t]));

describe("transcribed official answer keys", () => {
  it("has one key per test", () => {
    const ids = ALL_KEYS.map((k) => k.test);
    expect(new Set(ids).size).toBe(ids.length);
  });

  for (const key of ALL_KEYS) {
    const test = byId.get(key.test);
    describe(`${key.test} (${test ? `${test.t} ${test.y} · ${test.e}` : "missing"})`, () => {
      it("points at a test in the index that has a packet", () => {
        expect(test).toBeDefined();
        expect(test!.f?.some((f) => f[0] === "test")).toBe(true);
      });
      it("is well formed", () => {
        expect(checkKey(key)).toEqual([]);
        expect(key.items.length).toBeGreaterThan(10);
      });
      it("numbers its questions in order", () => {
        // Labels are "12", "25a", "44.10" or packet-style "P3.1d": a letter prefix, then the question number.
        const parsed = key.items.map((i) => {
          const m = i.n.match(/^([A-Za-z]*)(\d+)/);
          expect(m, `label ${i.n}`).not.toBeNull();
          return { n: i.n, prefix: m![1]!, num: Number(m![2]) };
        });
        const done = new Set<string>();
        for (let k = 0; k < parsed.length; k++) {
          const cur = parsed[k]!,
            prev = parsed[k - 1];
          if (!prev || prev.prefix !== cur.prefix) {
            expect(done.has(cur.prefix), `${cur.n}: "${cur.prefix}" labels are split up`).toBe(false);
            if (prev) done.add(prev.prefix);
            expect(cur.num, `${cur.n} starts a run`).toBe(1);
          } else expect(cur.num >= prev.num && cur.num <= prev.num + 1, `${cur.n} after ${prev.n}`).toBe(true);
        }
      });
      it("has a positive total", () => {
        expect(key.items.reduce((s, i) => s + itemPoints(i), 0)).toBeGreaterThan(0);
      });
    });
  }
});
