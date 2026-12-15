/**
 * Designer Genes: transcription, translation and point-mutation drills using
 * the standard genetic code (NCBI translation table 1).
 */
import { mulberry32, type Rng } from "@sciolyguide/qbank";

const BASES = "UCAG";
/** Standard code, codons ordered UUU, UUC, UUA, UUG, UCU, … (first base slowest). */
const AA = "FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG";

export const THREE: Record<string, string> = {
  A: "Ala", R: "Arg", N: "Asn", D: "Asp", C: "Cys", Q: "Gln", E: "Glu", G: "Gly", H: "His", I: "Ile",
  L: "Leu", K: "Lys", M: "Met", F: "Phe", P: "Pro", S: "Ser", T: "Thr", W: "Trp", Y: "Tyr", V: "Val", "*": "Stop",
};
const FROM_THREE = Object.fromEntries(Object.entries(THREE).map(([k, v]) => [v.toLowerCase(), k]));

/** One-letter amino acid (or "*" for stop) for an mRNA codon. */
export function translateCodon(codon: string): string {
  const c = codon.toUpperCase().replace(/T/g, "U");
  const i = BASES.indexOf(c[0]!) * 16 + BASES.indexOf(c[1]!) * 4 + BASES.indexOf(c[2]!);
  return AA[i] ?? "?";
}

/** All 64 codons with their amino acid, for the reference table. */
export const CODON_TABLE: { codon: string; aa: string }[] = [...BASES].flatMap((a) =>
  [...BASES].flatMap((b) => [...BASES].map((c) => ({ codon: a + b + c, aa: translateCodon(a + b + c) }))),
);

const COMP: Record<string, string> = { A: "T", T: "A", G: "C", C: "G" };
export const complementDna = (s: string) => [...s].map((b) => COMP[b] ?? b).join("");
export const dnaToMrna = (coding: string) => coding.replace(/T/g, "U");

/** Translate from the first AUG to the first stop (stop shown as "*"). */
export function translate(mrna: string): string {
  const start = mrna.indexOf("AUG");
  if (start < 0) return "";
  let out = "";
  for (let i = start; i + 3 <= mrna.length; i += 3) {
    const aa = translateCodon(mrna.slice(i, i + 3));
    out += aa;
    if (aa === "*") break;
  }
  return out;
}

const pick = <T>(rand: Rng, xs: readonly T[]) => xs[Math.floor(rand() * xs.length)]!;
const SENSE = CODON_TABLE.filter((c) => c.aa !== "*" && c.codon !== "AUG").map((c) => c.codon);
const STOPS = ["UAA", "UAG", "UGA"];

export type StrandView = "coding" | "template-3to5" | "template-5to3";

export interface TranslationTask {
  view: StrandView;
  /** The DNA shown to the student, read left to right. */
  shown: string;
  /** Ends labels for the shown strand, e.g. ["5'", "3'"]. */
  ends: [string, string];
  mrna: string;
  protein: string;
}

export function makeTranslation(seed: number, view: StrandView): TranslationTask {
  const rand = mulberry32(seed);
  const n = 4 + Math.floor(rand() * 4);
  // A short 5' UTR, then AUG, sense codons, a stop and a little 3' UTR.
  const utr5 = Array.from({ length: Math.floor(rand() * 3) }, () => pick(rand, ["G", "C", "U", "A"])).join("").replace(/AU$/, "AC");
  const orf = ["AUG", ...Array.from({ length: n }, () => pick(rand, SENSE)), pick(rand, STOPS)].join("");
  const utr3 = Array.from({ length: Math.floor(rand() * 3) }, () => pick(rand, ["G", "C", "U", "A"])).join("");
  let mrna = utr5 + orf + utr3;
  // Keep the first AUG at the true start.
  if (mrna.indexOf("AUG") !== utr5.length) mrna = orf + utr3;
  const coding = mrna.replace(/U/g, "T");
  const template = complementDna(coding); // aligned 3'→5' under the coding strand
  const shown = view === "coding" ? coding : view === "template-3to5" ? template : [...template].reverse().join("");
  const ends: [string, string] = view === "template-3to5" ? ["3'", "5'"] : ["5'", "3'"];
  return { view, shown, ends, mrna, protein: translate(mrna) };
}

/** Normalize a typed protein: one-letter (MKV*) or three-letter (Met-Lys-Val-Stop). */
export function parseProtein(input: string): string {
  const t = input.trim();
  const words = t.split(/[\s\-–—,.]+/).filter(Boolean);
  if (words.length > 1 || (words[0]?.length === 3 && FROM_THREE[words[0]!.toLowerCase()])) {
    return words.map((w) => FROM_THREE[w.toLowerCase()] ?? (w.toLowerCase() === "stop" ? "*" : "?")).join("");
  }
  return t.toUpperCase().replace(/[^A-Z*]/g, "");
}

export const sameProtein = (input: string, protein: string) => {
  const p = parseProtein(input);
  return p === protein || p === protein.replace(/\*$/, "");
};

export const cleanSeq = (s: string) => s.toUpperCase().replace(/[^ACGTU]/g, "");

export type MutationKind = "silent" | "missense" | "nonsense" | "frameshift";

export interface MutationTask {
  original: string; // coding-strand DNA
  mutated: string;
  kind: MutationKind;
  /** Plain description of what changed, shown after answering. */
  detail: string;
}

export function makeMutation(seed: number): MutationTask {
  const rand = mulberry32(seed);
  const kinds: MutationKind[] = ["silent", "missense", "nonsense", "frameshift"];
  const want = pick(rand, kinds);
  for (;;) {
    const n = 5 + Math.floor(rand() * 3);
    const mrna = ["AUG", ...Array.from({ length: n }, () => pick(rand, SENSE)), pick(rand, STOPS)].join("");
    const dna = mrna.replace(/U/g, "T");
    const p0 = translate(mrna);
    if (want === "frameshift") {
      const pos = 3 + Math.floor(rand() * (dna.length - 9));
      const ins = rand() < 0.5;
      const base = pick(rand, ["A", "C", "G", "T"]);
      const mutated = ins ? dna.slice(0, pos) + base + dna.slice(pos) : dna.slice(0, pos) + dna.slice(pos + 1);
      const detail = ins ? `One base (${base}) was inserted after position ${pos}, shifting every codon after it.` : `The base at position ${pos + 1} (${dna[pos]}) was deleted, shifting every codon after it.`;
      return { original: dna, mutated, kind: want, detail };
    }
    // A substitution somewhere inside the sense codons (not the start or stop).
    for (let tries = 0; tries < 60; tries++) {
      const pos = 3 + Math.floor(rand() * (dna.length - 6));
      const base = pick(rand, ["A", "C", "G", "T"].filter((b) => b !== dna[pos]));
      const mutated = dna.slice(0, pos) + base + dna.slice(pos + 1);
      const ci = Math.floor(pos / 3) * 3;
      const before = translateCodon(dna.slice(ci, ci + 3));
      const after = translateCodon(mutated.slice(ci, ci + 3));
      const kind: MutationKind = after === before ? "silent" : after === "*" ? "nonsense" : "missense";
      if (kind !== want || translate(dnaToMrna(mutated)) === p0 !== (kind === "silent")) continue;
      const cod = (s: string) => s.slice(ci, ci + 3).replace(/T/g, "U");
      const detail = `Codon ${ci / 3 + 1} changed from ${cod(dna)} (${THREE[before]}) to ${cod(mutated)} (${THREE[after]}).`;
      return { original: dna, mutated, kind, detail };
    }
  }
}
