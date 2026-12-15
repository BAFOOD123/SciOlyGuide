"use client";

import { useMemo, useState } from "react";
import { Segmented, Switch } from "@/components/ui/controls";
import { COLORS, formatOhms, makeResistor, parseOhms, sameOhms } from "@/lib/drills/resistors";
import { ScoreLine, Verdict, newSeed, useDrillScore } from "./shared";

const TOLS = [10, 5, 2, 1, 0.5, 0.25, 0.1];

/** Circuit Lab: read a resistor's value and tolerance from its color bands. */
export function ResistorDrill({ seed: first }: { seed: number }) {
  const [five, setFive] = useState(false);
  const [seed, setSeed] = useState(first);
  const r = useMemo(() => makeResistor(seed, five), [seed, five]);
  const [value, setValue] = useState("");
  const [tol, setTol] = useState<number | null>(null);
  const [names, setNames] = useState(false);
  const [checked, setChecked] = useState(false);
  const score = useDrillScore("cl-resistor");
  const parsed = parseOhms(value);
  const valueOk = sameOhms(parsed, r.ohms);
  const tolOk = tol === r.tol;

  const reset = () => {
    setValue("");
    setTol(null);
    setChecked(false);
  };
  const check = () => {
    if (!value.trim() || tol === null) return;
    setChecked(true);
    score.record(valueOk && tolOk);
  };
  const digits = r.bands.slice(0, five ? 3 : 2);
  const mult = r.bands[five ? 3 : 2]!;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented
          label="Resistor type"
          value={five ? 5 : 4}
          onChange={(v) => (setFive(v === 5), reset())}
          options={[
            { value: 4, label: "4-band" },
            { value: 5, label: "5-band" },
          ]}
        />
        <ScoreLine {...score} />
      </div>
      <section className="card space-y-5 p-5">
        <ResistorArt bands={r.bands} />
        <div className="flex items-center justify-between gap-3 text-sm">
          <span className={names ? "" : "text-zinc-500"}>{names ? r.bands.map((b) => COLORS[b]!.name).join(" · ") : "Color names hidden"}</span>
          <label className="flex items-center gap-2 text-[13px] text-zinc-600 dark:text-zinc-400">
            Show names
            <Switch checked={names} onChange={setNames} label="Show color names" />
          </label>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_auto] [&>*]:min-w-0">
          <label className="block space-y-1">
            <span className="block text-sm font-medium">Resistance</span>
            <input
              className={`input max-w-xs ${checked ? (valueOk ? "border-emerald-500" : "border-red-500") : ""}`}
              value={value}
              disabled={checked}
              placeholder="e.g. 4.7k, 4k7 or 4700"
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && check()}
            />
            <span className="block text-xs text-zinc-500">{value.trim() && !Number.isNaN(parsed) && !checked ? `Reads as ${formatOhms(parsed)}` : "Ω is assumed; k and M work too."}</span>
          </label>
          <div className="space-y-1">
            <span className="block text-sm font-medium">Tolerance</span>
            <Segmented label="Tolerance" value={tol ?? -1} onChange={(v) => !checked && setTol(v)} options={TOLS.map((t) => ({ value: t, label: `±${t}%` }))} />
          </div>
        </div>
        {checked ? (
          <div className="space-y-2 rounded-xl bg-zinc-50 p-4 text-sm dark:bg-white/[0.04]">
            <Verdict ok={valueOk && tolOk}>
              {formatOhms(r.ohms)} ±{r.tol}%
            </Verdict>
            <p className="text-zinc-700 dark:text-zinc-300">
              {digits.map((b) => `${COLORS[b]!.name} (${COLORS[b]!.digit})`).join(", ")} → {digits.map((b) => COLORS[b]!.digit).join("")}; {COLORS[mult]!.name} multiplier ×10
              <sup>{COLORS[mult]!.exp}</sup> → {formatOhms(r.ohms)}. {COLORS[r.bands.at(-1)!]!.name} band = ±{r.tol}%.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              autoFocus
              onClick={() => {
                setSeed(newSeed());
                reset();
              }}
            >
              Next resistor
            </button>
          </div>
        ) : (
          <button type="button" className="btn btn-primary" disabled={!value.trim() || tol === null} onClick={check}>
            Check
          </button>
        )}
      </section>
      <section className="card p-5 text-sm">
        <h2 className="mb-2 font-semibold">Reading order</h2>
        <p className="text-zinc-600 dark:text-zinc-400">
          Hold the resistor with the tolerance band (often gold or silver, set a little apart) on the right. Read the digit bands left to right, then multiply by
          ten to the power of the multiplier band. Gold as a multiplier means ×0.1 and silver ×0.01.
        </p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {Object.entries(COLORS).map(([k, c]) => (
            <span key={k} className="inline-flex items-center gap-1.5 rounded-full bg-black/[0.04] py-1 pl-1 pr-2.5 text-[12px] dark:bg-white/[0.06]">
              <span className="size-4 rounded-full ring-1 ring-black/10" style={{ background: c.hex }} aria-hidden />
              {c.name}
              {c.digit !== undefined ? ` ${c.digit}` : ""}
              {c.tol !== undefined ? ` · ±${c.tol}%` : ""}
            </span>
          ))}
        </div>
      </section>
    </div>
  );
}

function ResistorArt({ bands }: { bands: string[] }) {
  const n = bands.length;
  // Digit and multiplier bands evenly spaced on the left; tolerance band set apart on the right.
  const xs = bands.map((_, i) => (i < n - 1 ? 118 + i * 34 : 322));
  return (
    <svg viewBox="0 0 440 110" className="mx-auto block w-full max-w-md" role="img" aria-label="Resistor with color bands">
      <line x1="0" y1="55" x2="440" y2="55" stroke="#a1a1a6" strokeWidth="5" strokeLinecap="round" />
      <path d="M86 28c0-9 7-15 16-15h22c8 0 12 6 20 6h152c8 0 12-6 20-6h22c9 0 16 6 16 15v54c0 9-7 15-16 15h-22c-8 0-12-6-20-6H144c-8 0-12 6-20 6h-22c-9 0-16-6-16-15Z" fill="#e8d3a8" stroke="#c9b083" />
      {bands.map((b, i) => (
        <rect key={i} x={xs[i]! - 8} y={i === 0 || i === n - 1 ? 13 : 19} width="16" height={i === 0 || i === n - 1 ? 84 : 72} fill={COLORS[b]!.hex} stroke="rgba(0,0,0,0.12)" />
      ))}
    </svg>
  );
}
