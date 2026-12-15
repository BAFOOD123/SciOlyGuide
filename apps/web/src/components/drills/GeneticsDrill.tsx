"use client";

import { useMemo, useState } from "react";
import { Segmented } from "@/components/ui/controls";
import {
  CODON_TABLE,
  THREE,
  cleanSeq,
  dnaToMrna,
  makeMutation,
  makeTranslation,
  sameProtein,
  translate,
  type MutationKind,
  type StrandView,
} from "@/lib/drills/genetics";
import { ScoreLine, Verdict, newSeed, useDrillScore } from "./shared";

const three = (p: string) => [...p].map((c) => THREE[c] ?? c).join("-");

/** Designer Genes: transcription/translation and point-mutation drills. */
export function GeneticsDrill({ seed }: { seed: number }) {
  const [mode, setMode] = useState<"translate" | "mutate">("translate");
  return (
    <div className="space-y-5">
      <Segmented
        label="Drill"
        value={mode}
        onChange={setMode}
        options={[
          { value: "translate", label: "Transcribe & translate" },
          { value: "mutate", label: "Classify mutations" },
        ]}
      />
      {mode === "translate" ? <Translate seed={seed} /> : <Mutations seed={seed} />}
      <CodonTable />
    </div>
  );
}

const VIEWS: { value: StrandView; label: string; hint: string }[] = [
  { value: "coding", label: "Coding strand", hint: "The coding (sense) strand matches the mRNA, with T in place of U." },
  { value: "template-3to5", label: "Template 3′→5′", hint: "Complement each base to get the mRNA, read left to right 5′→3′." },
  { value: "template-5to3", label: "Template 5′→3′", hint: "Complement and reverse: mRNA is antiparallel to the template." },
];

function Translate({ seed: first }: { seed: number }) {
  const [view, setView] = useState<StrandView>("coding");
  const [seed, setSeed] = useState(first);
  const task = useMemo(() => makeTranslation(seed, view), [seed, view]);
  const [mrna, setMrna] = useState("");
  const [protein, setProtein] = useState("");
  const [checked, setChecked] = useState(false);
  const score = useDrillScore("dg-translate");
  const mrnaOk = cleanSeq(mrna).replace(/T/g, "U") === task.mrna;
  const protOk = sameProtein(protein, task.protein);
  const start = task.mrna.indexOf("AUG");
  const codons = task.mrna.slice(start).match(/.{1,3}/g) ?? [];

  const check = () => {
    setChecked(true);
    score.record(mrnaOk && protOk);
  };
  const next = () => {
    setSeed(newSeed());
    setMrna("");
    setProtein("");
    setChecked(false);
  };

  return (
    <section className="card space-y-4 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented label="Strand shown" value={view} onChange={(v) => (setView(v), setChecked(false), setMrna(""), setProtein(""))} options={VIEWS} />
        <ScoreLine {...score} />
      </div>
      <p className="text-sm text-zinc-600 dark:text-zinc-400">{VIEWS.find((v) => v.value === view)!.hint} Translation starts at the first AUG and ends at a stop codon.</p>
      <div className="overflow-x-auto rounded-xl bg-zinc-50 px-4 py-3 dark:bg-white/[0.04]">
        <p className="whitespace-nowrap font-mono text-[17px] tracking-[0.18em]">
          <span className="text-[13px] tracking-normal text-zinc-500">{task.ends[0]} </span>
          {task.shown}
          <span className="text-[13px] tracking-normal text-zinc-500"> {task.ends[1]}</span>
        </p>
      </div>
      <label className="block space-y-1">
        <span className="block text-sm font-medium">mRNA, 5′→3′</span>
        <input
          className={`input font-mono tracking-wider ${checked ? (mrnaOk ? "border-emerald-500" : "border-red-500") : ""}`}
          value={mrna}
          disabled={checked}
          spellCheck={false}
          autoComplete="off"
          onChange={(e) => setMrna(e.target.value.toUpperCase())}
        />
      </label>
      <label className="block space-y-1">
        <span className="block text-sm font-medium">Protein</span>
        <input
          className={`input ${checked ? (protOk ? "border-emerald-500" : "border-red-500") : ""}`}
          value={protein}
          disabled={checked}
          placeholder="Met-Lys-… or MK…"
          spellCheck={false}
          autoComplete="off"
          onChange={(e) => setProtein(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !checked && mrna && protein && check()}
        />
        <span className="block text-xs text-zinc-500">Three-letter codes with hyphens, or one-letter codes. Ending with Stop is optional.</span>
      </label>
      {checked ? (
        <div className="space-y-3 rounded-xl bg-zinc-50 p-4 text-sm dark:bg-white/[0.04]">
          <Verdict ok={mrnaOk && protOk}>{mrnaOk && protOk ? "Both right" : !mrnaOk ? "Check the mRNA" : "mRNA right, protein off"}</Verdict>
          <p className="font-mono text-[13px] text-zinc-700 dark:text-zinc-300">
            mRNA: {task.mrna.slice(0, start)}
            {start > 0 ? " " : ""}
            {codons.join(" ")}
          </p>
          <div className="flex flex-wrap gap-1.5 font-mono text-[12px]">
            {codons.map((c, i) => (
              <span key={i} className="rounded-md bg-white px-1.5 py-0.5 ring-1 ring-black/[0.06] dark:bg-zinc-800 dark:ring-white/[0.08]">
                {c} → {THREE[CODON_TABLE.find((x) => x.codon === c)?.aa ?? ""] ?? "?"}
              </span>
            ))}
          </div>
          <p>
            <span className="text-zinc-500">Protein:</span> <strong>{three(task.protein)}</strong> ({task.protein.replace("*", "")})
          </p>
          <button type="button" className="btn btn-primary" onClick={next} autoFocus>
            Next sequence
          </button>
        </div>
      ) : (
        <button type="button" className="btn btn-primary" disabled={!mrna.trim() || !protein.trim()} onClick={check}>
          Check
        </button>
      )}
    </section>
  );
}

const KINDS: { id: MutationKind; label: string; hint: string }[] = [
  { id: "silent", label: "Silent", hint: "Same amino acid" },
  { id: "missense", label: "Missense", hint: "Different amino acid" },
  { id: "nonsense", label: "Nonsense", hint: "Early stop codon" },
  { id: "frameshift", label: "Frameshift", hint: "Insertion or deletion" },
];

function Mutations({ seed: first }: { seed: number }) {
  const [seed, setSeed] = useState(first);
  const task = useMemo(() => makeMutation(seed), [seed]);
  const [pick, setPick] = useState<MutationKind | null>(null);
  const score = useDrillScore("dg-mutation");
  const p0 = translate(dnaToMrna(task.original));
  const p1 = translate(dnaToMrna(task.mutated));

  return (
    <section className="card space-y-4 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Both are coding strands, 5′→3′. What kind of mutation is it?</p>
        <ScoreLine {...score} />
      </div>
      <div className="space-y-1 overflow-x-auto rounded-xl bg-zinc-50 px-4 py-3 font-mono text-[16px] tracking-[0.16em] dark:bg-white/[0.04]">
        <p className="whitespace-nowrap">
          <span className="inline-block w-20 text-[12px] tracking-normal text-zinc-500">Original</span>
          {task.original}
        </p>
        <p className="whitespace-nowrap">
          <span className="inline-block w-20 text-[12px] tracking-normal text-zinc-500">Mutated</span>
          {pick
            ? [...task.mutated].map((b, i) => (
                <span key={i} className={b !== task.original[i] ? "rounded bg-amber-300/60 dark:bg-amber-500/40" : ""}>
                  {b}
                </span>
              ))
            : task.mutated}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {KINDS.map((k) => {
          const chosen = pick === k.id;
          const right = pick && k.id === task.kind;
          return (
            <button
              key={k.id}
              type="button"
              disabled={!!pick}
              onClick={() => (setPick(k.id), score.record(k.id === task.kind))}
              className={`rounded-xl px-3 py-2.5 text-left transition-colors ${
                right
                  ? "bg-emerald-500/15 text-emerald-800 ring-1 ring-emerald-500 dark:text-emerald-300"
                  : chosen
                    ? "bg-red-500/10 text-red-700 ring-1 ring-red-500 dark:text-red-300"
                    : "bg-black/[0.04] hover:bg-black/[0.07] disabled:hover:bg-black/[0.04] dark:bg-white/[0.06] dark:hover:bg-white/[0.1]"
              }`}
            >
              <span className="block text-sm font-semibold">{k.label}</span>
              <span className="block text-xs opacity-70">{k.hint}</span>
            </button>
          );
        })}
      </div>
      {pick && (
        <div className="space-y-2 rounded-xl bg-zinc-50 p-4 text-sm dark:bg-white/[0.04]">
          <Verdict ok={pick === task.kind}>{KINDS.find((k) => k.id === task.kind)!.label}</Verdict>
          <p className="text-zinc-700 dark:text-zinc-300">{task.detail}</p>
          <p className="text-zinc-700 dark:text-zinc-300">
            <span className="text-zinc-500">Before:</span> {three(p0)}
            <br />
            <span className="text-zinc-500">After:</span> {three(p1)}
          </p>
          <button
            type="button"
            className="btn btn-primary"
            autoFocus
            onClick={() => {
              setSeed(newSeed());
              setPick(null);
            }}
          >
            Next mutation
          </button>
        </div>
      )}
    </section>
  );
}

const B = ["U", "C", "A", "G"];

function CodonTable() {
  return (
    <details className="card group p-5">
      <summary className="cursor-pointer list-none font-semibold [&::-webkit-details-marker]:hidden">
        Codon table <span className="ml-1 text-sm font-normal text-zinc-500 group-open:hidden">Show</span>
      </summary>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[36rem] border-collapse text-center font-mono text-[12px]">
          <thead>
            <tr className="text-zinc-500">
              <th className="p-1.5 font-sans text-[11px] font-medium">1st \ 2nd</th>
              {B.map((b) => (
                <th key={b} className="p-1.5">
                  {b}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {B.map((first) => (
              <tr key={first} className="border-t border-black/[0.06] dark:border-white/[0.08]">
                <th className="p-1.5 text-zinc-500">{first}</th>
                {B.map((second) => (
                  <td key={second} className="p-1.5 align-top">
                    {B.map((third) => {
                      const codon = first + second + third;
                      const aa = CODON_TABLE.find((c) => c.codon === codon)!.aa;
                      return (
                        <div key={third} className={aa === "*" ? "text-red-600 dark:text-red-400" : aa === "M" ? "font-semibold text-emerald-700 dark:text-emerald-400" : ""}>
                          {codon} {THREE[aa]}
                        </div>
                      );
                    })}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
