"use client";

import { useMemo, useState } from "react";
import { attackRate, close, makeOutbreak, oddsRatio, pct1, r2, relativeRisk, type FoodRow } from "@/lib/drills/outbreak";
import { ScoreLine, Verdict, newSeed, useDrillScore } from "./shared";

type Field = "arAte" | "arNot" | "rr" | "or";
const FIELDS: { id: Field; label: string; hint: string }[] = [
  { id: "arAte", label: "Attack rate, ate it (%)", hint: "a ÷ (a + b)" },
  { id: "arNot", label: "Attack rate, didn't eat it (%)", hint: "c ÷ (c + d)" },
  { id: "rr", label: "Relative risk", hint: "AR ate ÷ AR didn't eat" },
  { id: "or", label: "Odds ratio", hint: "(a × d) ÷ (b × c)" },
];

function truth(r: FoodRow): Record<Field, number> {
  return { arAte: pct1(attackRate(r.a, r.b)), arNot: pct1(attackRate(r.c, r.d)), rr: r2(relativeRisk(r)), or: r2(oddsRatio(r)) };
}

/** Disease Detectives: find the outbreak vehicle from a food-specific attack-rate table. */
export function OutbreakDrill({ seed: first }: { seed: number }) {
  const [seed, setSeed] = useState(first);
  const o = useMemo(() => makeOutbreak(seed), [seed]);
  const [food, setFood] = useState("");
  const [vals, setVals] = useState<Record<Field, string>>({ arAte: "", arNot: "", rr: "", or: "" });
  const [checked, setChecked] = useState(false);
  const score = useDrillScore("dd-outbreak");

  const row = o.rows.find((r) => r.food === food);
  const t = row ? truth(row) : null;
  const ok: Record<Field, boolean> | null = t
    ? {
        arAte: close(vals.arAte, t.arAte, 0.6),
        arNot: close(vals.arNot, t.arNot, 0.6),
        rr: close(vals.rr, t.rr, Math.max(0.02, t.rr * 0.02)),
        or: close(vals.or, t.or, Math.max(0.02, t.or * 0.02)),
      }
    : null;
  const allOk = !!ok && food === o.culprit && Object.values(ok).every(Boolean);

  const check = () => {
    if (!row) return;
    setChecked(true);
    score.record(allOk);
  };
  const next = () => {
    setSeed(newSeed());
    setFood("");
    setVals({ arAte: "", arNot: "", rr: "", or: "" });
    setChecked(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex justify-end">
        <ScoreLine {...score} />
      </div>
      <section className="card space-y-4 p-5">
        <p className="text-[15px] leading-relaxed">
          <strong>{o.ill}</strong> of the <strong>{o.guests}</strong> people at {o.setting} fell ill with vomiting and diarrhea within two days. Every guest was interviewed
          about what they ate. Pick the most likely vehicle, then work out its attack rates, relative risk and odds ratio.
        </p>
        <div className="relative -mx-5 overflow-x-auto px-5">
          <table className="w-full min-w-[36rem] text-sm tabular-nums">
            <thead className="text-[12px] text-zinc-500">
              <tr>
                <th rowSpan={2} className="pb-1 text-left font-semibold">
                  Food
                </th>
                <th colSpan={checked ? 4 : 3} className="border-b border-black/[0.08] pb-1 font-semibold dark:border-white/[0.1]">
                  Ate it
                </th>
                <th colSpan={checked ? 4 : 3} className="border-b border-black/[0.08] pb-1 font-semibold dark:border-white/[0.1]">
                  Didn&apos;t eat it
                </th>
                {checked && <th rowSpan={2} className="pb-1 font-semibold">RR</th>}
              </tr>
              <tr>
                {["Ill", "Well", "Total", ...(checked ? ["AR"] : []), "Ill", "Well", "Total", ...(checked ? ["AR"] : [])].map((h, i) => (
                  <th key={i} className="px-2 pt-1 font-medium">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.07]">
              {o.rows.map((r) => {
                const sel = food === r.food;
                const culprit = checked && r.food === o.culprit;
                return (
                  <tr key={r.food} className={`${sel ? "bg-brand-600/[0.06] dark:bg-brand-400/10" : ""} ${culprit ? "font-semibold" : ""}`}>
                    <td className="py-1 pr-2 text-left">
                      <label className={`-ml-2 flex items-center gap-2 rounded-lg px-2 py-1.5 ${checked ? "" : "cursor-pointer hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"}`}>
                        <input type="radio" name="vehicle" className="size-4 accent-brand-600" checked={sel} disabled={checked} onChange={() => setFood(r.food)} />
                        {r.food}
                      </label>
                    </td>
                    <td className="px-2 text-center">{r.a}</td>
                    <td className="px-2 text-center">{r.b}</td>
                    <td className="px-2 text-center text-zinc-500">{r.a + r.b}</td>
                    {checked && <td className="px-2 text-center">{pct1(attackRate(r.a, r.b))}%</td>}
                    <td className="px-2 text-center">{r.c}</td>
                    <td className="px-2 text-center">{r.d}</td>
                    <td className="px-2 text-center text-zinc-500">{r.c + r.d}</td>
                    {checked && <td className="px-2 text-center">{pct1(attackRate(r.c, r.d))}%</td>}
                    {checked && <td className={`px-2 text-center ${culprit ? "text-brand-700 dark:text-brand-300" : ""}`}>{r2(relativeRisk(r))}</td>}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-zinc-500">
          Tap a food to suspect it. Letters in the hints: a = ate and ill, b = ate and well, c = didn&apos;t eat and ill, d = didn&apos;t eat and well.
        </p>
      </section>

      <section className="card space-y-4 p-5">
        <h2 className="font-semibold">{food ? `Suspected vehicle: ${food}` : "Choose the suspected vehicle in the table"}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {FIELDS.map((f) => (
            <label key={f.id} className="block space-y-1">
              <span className="block text-sm font-medium">{f.label}</span>
              <input
                className={`input tabular-nums ${checked && ok ? (ok[f.id] ? "border-emerald-500" : "border-red-500") : ""}`}
                inputMode="decimal"
                value={vals[f.id]}
                disabled={!food || checked}
                onChange={(e) => setVals((v) => ({ ...v, [f.id]: e.target.value }))}
                onKeyDown={(e) => e.key === "Enter" && check()}
              />
              <span className="block text-xs text-zinc-500">
                {checked && t ? (
                  <>
                    {ok?.[f.id] ? "Right" : "Answer"}: <strong className="text-zinc-800 dark:text-zinc-200">{f.id.startsWith("ar") ? `${t[f.id]}%` : t[f.id]}</strong> · {f.hint}
                  </>
                ) : (
                  f.hint
                )}
              </span>
            </label>
          ))}
        </div>
        {checked && row && t ? (
          <div className="space-y-3 rounded-xl bg-zinc-50 p-4 text-sm dark:bg-white/[0.04]">
            <Verdict ok={food === o.culprit}>{food === o.culprit ? `${food} is the vehicle` : `The vehicle was ${o.culprit}, not ${food}`}</Verdict>
            <p className="text-zinc-700 dark:text-zinc-300">
              {o.culprit} has by far the highest relative risk: people who ate it were much more likely to get sick than people who didn&apos;t, and nearly
              every sick guest ate it. Foods with a relative risk near 1 are just as risky to skip as to eat.
            </p>
            <p className="font-mono text-[13px] leading-relaxed text-zinc-700 dark:text-zinc-300">
              AR ate = {row.a} ÷ {row.a + row.b} = {t.arAte}%
              <br />
              AR didn&apos;t eat = {row.c} ÷ {row.c + row.d} = {t.arNot}%
              <br />
              RR = {t.arAte}% ÷ {t.arNot}% = {t.rr}
              <br />
              OR = ({row.a} × {row.d}) ÷ ({row.b} × {row.c}) = {t.or}
            </p>
            <button type="button" className="btn btn-primary" onClick={next} autoFocus>
              New outbreak
            </button>
          </div>
        ) : (
          <button type="button" className="btn btn-primary" disabled={!food || Object.values(vals).some((v) => !v.trim())} onClick={check}>
            Check
          </button>
        )}
      </section>
    </div>
  );
}
