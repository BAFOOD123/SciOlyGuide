/**
 * Integrity checks for every bank: these guard answer-key accuracy problems that
 * plague scraped question banks (duplicate options, the answer listed as a
 * distractor, missing explanations, broken generated numbers).
 */
import { describe, expect, it } from "vitest";
import { materialize, present, grade, type Question } from "../src/index.ts";
import { BANKS, questionById } from "../src/banks/index.ts";

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

function checkQuestion(q: Question): string[] {
  const errs: string[] = [];
  if (!q.prompt.trim()) errs.push("empty prompt");
  if (q.explanation.trim().length < 12) errs.push("explanation too short");
  if (/\b(undefined|NaN|Infinity)\b/.test(q.prompt + q.explanation + q.correct.join() + (q.distractors ?? []).join()))
    errs.push("contains undefined/NaN/Infinity");
  if (/\b(?:this|the|following|each) (?:image|figure|photo|photograph|diagram|map|graph|chart|chromatogram|hydrograph|spectrum|micrograph)\b|\bpictured\b|\bshown (?:below|above)\b/i.test(q.prompt) && !q.figure && !q.table)
    errs.push("prompt mentions a figure but has none");
  switch (q.type) {
    case "mcq":
    case "multi": {
      const opts = [...q.correct, ...(q.distractors ?? [])].map(norm);
      if ((q.distractors?.length ?? 0) < (q.type === "mcq" ? 2 : 1)) errs.push("too few distractors");
      if (new Set(opts).size !== opts.length) errs.push("duplicate options");
      if (q.correct.some((c) => !c.trim())) errs.push("empty answer");
      if ((q.distractors ?? []).some((d) => !d.trim())) errs.push("empty distractor");
      break;
    }
    case "tf":
      if (!["True", "False"].includes(q.correct[0]!)) errs.push("tf answer must be True/False");
      break;
    case "numeric":
      if (!q.numeric || !Number.isFinite(q.numeric.value)) errs.push("numeric value missing");
      if (q.distractors && new Set([q.correct[0], ...q.distractors].map(norm)).size !== q.distractors.length + 1) errs.push("duplicate numeric options");
      break;
    case "short":
      if (!q.correct.length || q.correct.some((c) => !c.trim())) errs.push("no accepted answers");
      if (q.distractors?.some((d) => q.correct.map(norm).includes(norm(d)))) errs.push("accepted answer listed as distractor");
      break;
  }
  return errs;
}

describe.each(BANKS.map((b) => [b.event, b] as const))("%s bank", (_event, bank) => {
  it("has unique ids and known topics", () => {
    const ids = bank.questions.map((q) => q.id);
    expect(new Set(ids).size).toBe(ids.length);
    const topics = new Set(bank.topics.map((t) => t.slug));
    expect(topics.size).toBe(bank.topics.length);
    for (const q of bank.questions) expect(topics.has(q.topic), q.id).toBe(true);
  });

  it("every topic has questions or a generator", () => {
    for (const t of bank.topics) {
      const n = bank.questions.filter((q) => q.topic === t.slug).length + bank.generators.filter((g) => g.topic === t.slug).length;
      expect(n, `${bank.event}:${t.slug}`).toBeGreaterThan(0);
    }
  });

  it("authored questions are well formed", () => {
    const problems = bank.questions.map((q) => [q.id, checkQuestion(q)] as const).filter(([, e]) => e.length);
    expect(problems).toEqual([]);
  });

  it("no duplicate prompts", () => {
    const seen = new Map<string, string>();
    const dups: string[] = [];
    for (const q of bank.questions) {
      const k = norm(q.prompt);
      if (seen.has(k)) dups.push(`${seen.get(k)} = ${q.id}`);
      seen.set(k, q.id);
    }
    expect(dups).toEqual([]);
  });

  if (bank.generators.length) {
    it("generators produce valid, gradable questions across many seeds", () => {
      const problems: string[] = [];
      for (const g of bank.generators) {
        const prompts = new Set<string>();
        for (let s = 1; s <= 150; s++) {
          const seed = (s * 2654435761) >>> 0;
          let q: Question;
          try {
            q = materialize(bank, g, seed);
          } catch (e) {
            problems.push(`${g.id}@${seed}: threw ${(e as Error).message}`);
            continue;
          }
          prompts.add(q.prompt + JSON.stringify(q.table ?? null) + (q.figure?.svg ?? q.figure?.alt ?? ""));
          const errs = checkQuestion(q);
          if ((q.distractors?.length ?? 0) < 3) errs.push(`only ${q.distractors?.length ?? 0} distractors`);
          if (q.type === "numeric" && q.numeric!.value < 0 && !/-|−/.test(q.correct[0]!)) errs.push("lost sign");
          if (errs.length) problems.push(`${g.id}@${seed}: ${errs.join(", ")} — ${q.prompt.slice(0, 80)}`);
          // Round trip: regenerate from the id.
          const again = questionById(q.id);
          if (!again || again.prompt !== q.prompt) problems.push(`${g.id}@${seed}: id does not regenerate`);
          // Presented both ways, the item grades its own answer as correct.
          const mc = present(q, "mc", 7);
          if (mc.kind === "choice" && !grade(mc, { choice: mc.answer![0] })) problems.push(`${g.id}@${seed}: mc self-grade failed`);
          const fr = present(q, "fr", 7);
          if (fr.kind === "numeric" && !grade(fr, { text: q.correct[0]!.replace(/ [^\d×⁰-⁹⁻.,\- ].*$/, "") }))
            problems.push(`${g.id}@${seed}: typed answer "${q.correct[0]}" does not grade as correct`);
        }
        if (prompts.size < 10) problems.push(`${g.id}: only ${prompts.size} distinct prompts in 150 seeds`);
      }
      expect(problems.slice(0, 40)).toEqual([]);
    });
  }
});
