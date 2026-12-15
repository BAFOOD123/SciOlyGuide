"use client";

import { useMemo, useState } from "react";
import { mulberry32 } from "@sciolyguide/qbank";
import { Segmented } from "@/components/ui/controls";
import { POWDERS, POWDER_TESTS, contradictions, type Powder, type PowderTest } from "@/lib/drills/powders";
import { ScoreLine, Verdict, useDrillScore } from "./shared";

function deck(seed: number): Powder[] {
  const rand = mulberry32(seed);
  const out = POWDERS.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

const TEST_LABEL = Object.fromEntries(POWDER_TESTS.map((t) => [t.id, t.label])) as Record<PowderTest, string>;

/** Forensics unknown-powder lab: run bench tests on an unknown, then name it. */
export function PowderLab({ seed }: { seed: number }) {
  const [view, setView] = useState<"lab" | "chart">("lab");
  const order = useMemo(() => deck(seed), [seed]);
  const [n, setN] = useState(0);
  const actual = order[n % order.length]!;
  const [ran, setRan] = useState<PowderTest[]>([]);
  const [guess, setGuess] = useState("");
  const [wrong, setWrong] = useState<{ id: string; against: PowderTest[] }[]>([]);
  const [done, setDone] = useState<"solved" | "revealed" | null>(null);
  const score = useDrillScore("forensics-powders");

  const run = (t: PowderTest) => setRan((r) => (r.includes(t) ? r : [...r, t]));
  const identify = () => {
    const g = POWDERS.find((p) => p.id === guess);
    if (!g || done) return;
    if (g.id === actual.id) {
      setDone("solved");
      score.record(wrong.length === 0);
    } else {
      setWrong((w) => [...w, { id: g.id, against: contradictions(g, actual, ran) }]);
      setGuess("");
    }
  };
  const next = () => {
    setN((x) => x + 1);
    setRan([]);
    setGuess("");
    setWrong([]);
    setDone(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="View"
          value={view}
          onChange={setView}
          options={[
            { value: "lab", label: "Unknowns" },
            { value: "chart", label: "Results chart" },
          ]}
        />
        <ScoreLine {...score} />
      </div>

      {view === "chart" ? (
        <ResultsChart />
      ) : (
        <>
          <section className="card space-y-4 p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-lg font-semibold">Unknown {n + 1}</h2>
              <p className="text-[13px] text-zinc-500">
                {ran.length} test{ran.length === 1 ? "" : "s"} run
              </p>
            </div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              A white powder from the list of 15. Run tests in any order; fewer tests is faster at a station. Tip: iodine and HCl first flag starch and the three
              carbonates, then the flame test splits most of the rest.
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {POWDER_TESTS.map((t) => {
                const did = ran.includes(t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    title={t.how}
                    onClick={() => run(t.id)}
                    disabled={did}
                    className={`rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                      did ? "bg-brand-600/10 text-brand-700 dark:bg-brand-400/15 dark:text-brand-300" : "bg-black/[0.04] hover:bg-black/[0.07] dark:bg-white/[0.06] dark:hover:bg-white/[0.1]"
                    }`}
                  >
                    {did ? "✓ " : ""}
                    {t.label}
                  </button>
                );
              })}
            </div>
            {ran.length > 0 && (
              <ul className="divide-y divide-black/[0.06] overflow-hidden rounded-xl bg-zinc-50 dark:divide-white/[0.07] dark:bg-white/[0.04]" aria-live="polite">
                {ran.map((t) => (
                  <li key={t} className="grid gap-0.5 px-4 py-2.5 text-sm sm:grid-cols-[9rem_1fr] sm:gap-4">
                    <span className="font-medium">{TEST_LABEL[t]}</span>
                    <span className="text-zinc-700 dark:text-zinc-300">{actual.results[t]}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card space-y-3 p-5">
            {done ? (
              <div className="space-y-2 text-sm">
                {done === "solved" ? (
                  <Verdict ok>
                    {actual.name} ({actual.formula}){wrong.length ? ` after ${wrong.length} wrong guess${wrong.length > 1 ? "es" : ""}` : ""}
                  </Verdict>
                ) : (
                  <p className="font-semibold">
                    It was {actual.name} ({actual.formula}).
                  </p>
                )}
                <p className="text-zinc-700 dark:text-zinc-300">
                  <span className="text-zinc-500">What gives it away:</span> {actual.key}
                </p>
                <button type="button" className="btn btn-primary mt-2" onClick={next} autoFocus>
                  Next unknown
                </button>
              </div>
            ) : (
              <>
                <label htmlFor="powder-guess" className="block text-sm font-medium">
                  Your identification
                </label>
                <div className="flex flex-wrap gap-2">
                  <select id="powder-guess" className="input max-w-xs" value={guess} onChange={(e) => setGuess(e.target.value)}>
                    <option value="">Choose a powder…</option>
                    {[...POWDERS]
                      .sort((a, b) => a.name.localeCompare(b.name))
                      .map((p) => (
                        <option key={p.id} value={p.id} disabled={wrong.some((w) => w.id === p.id)}>
                          {p.name}
                        </option>
                      ))}
                  </select>
                  <button type="button" className="btn btn-primary" disabled={!guess || ran.length === 0} onClick={identify}>
                    Identify
                  </button>
                  <button type="button" className="btn btn-ghost" onClick={() => (setDone("revealed"), score.record(false))}>
                    Show answer
                  </button>
                </div>
                {ran.length === 0 && <p className="text-xs text-zinc-500">Run at least one test first.</p>}
                {wrong.map((w) => {
                  const g = POWDERS.find((p) => p.id === w.id)!;
                  return (
                    <div key={w.id} className="rounded-xl bg-zinc-50 p-3 text-sm dark:bg-white/[0.04]">
                      <Verdict ok={false}>Not {g.name}</Verdict>
                      {w.against.length ? (
                        <ul className="mt-1 space-y-1 text-zinc-700 dark:text-zinc-300">
                          {w.against.map((t) => (
                            <li key={t}>
                              <span className="font-medium">{TEST_LABEL[t]}:</span> {g.name.toLowerCase()} would give “{g.results[t]}” You saw “{actual.results[t]}”
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-1 text-zinc-700 dark:text-zinc-300">Nothing you&apos;ve run rules it out yet. Run another test before deciding.</p>
                      )}
                    </div>
                  );
                })}
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function ResultsChart() {
  return (
    <section className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[60rem] text-left text-[13px]">
          <thead className="bg-zinc-50 text-zinc-500 dark:bg-white/[0.04]">
            <tr>
              <th className="sticky left-0 bg-zinc-50 px-3 py-2 font-semibold dark:bg-zinc-900">Powder</th>
              {POWDER_TESTS.map((t) => (
                <th key={t.id} className="px-3 py-2 font-semibold" title={t.how}>
                  {t.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.07]">
            {POWDERS.map((p) => (
              <tr key={p.id} className="align-top">
                <th scope="row" className="sticky left-0 bg-white px-3 py-2 font-medium dark:bg-zinc-900">
                  {p.name}
                  <span className="block font-normal text-zinc-500">{p.formula}</span>
                </th>
                {POWDER_TESTS.map((t) => (
                  <td key={t.id} className="px-3 py-2 text-zinc-700 dark:text-zinc-300">
                    {p.results[t.id]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-black/[0.06] px-4 py-3 text-xs text-zinc-500 dark:border-white/[0.08]">
        Typical classroom results. Reagent strength and technique change what you see, so run a known sample alongside your unknowns when you can.
      </p>
    </section>
  );
}
