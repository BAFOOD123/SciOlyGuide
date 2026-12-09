"use client";

import { useState } from "react";
import type { CalcSpec, Field } from "./specs.ts";

const toneClass: Record<string, string> = {
  good: "text-emerald-600 dark:text-emerald-400",
  warn: "text-amber-600 dark:text-amber-400",
  bad: "text-rose-600 dark:text-rose-400",
};

function FieldInput({
  field,
  value,
  onChange,
}: {
  field: Field;
  value: number;
  onChange: (v: number) => void;
}) {
  if (field.kind === "toggle") {
    return (
      <label className="flex items-center justify-between gap-3 py-1">
        <span className="text-sm text-slate-700 dark:text-slate-300">{field.label}</span>
        <button
          type="button"
          role="switch"
          aria-checked={value === 1}
          onClick={() => onChange(value === 1 ? 0 : 1)}
          className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
            value === 1 ? "bg-brand-600" : "bg-slate-300 dark:bg-slate-600"
          }`}
        >
          <span
            className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
              value === 1 ? "translate-x-5" : "translate-x-0.5"
            }`}
          />
        </button>
      </label>
    );
  }

  if (field.kind === "select") {
    return (
      <label className="block">
        <span className="mb-1 block text-sm text-slate-700 dark:text-slate-300">{field.label}</span>
        <select
          className="input"
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
        >
          {field.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
    );
  }

  return (
    <label className="block">
      <span className="mb-1 block text-sm text-slate-700 dark:text-slate-300">
        {field.label}
        {field.unit ? <span className="text-slate-400"> ({field.unit})</span> : null}
      </span>
      <input
        className="input"
        type="number"
        inputMode="decimal"
        value={Number.isFinite(value) ? value : ""}
        step={field.step ?? "any"}
        min={field.min}
        max={field.max}
        onChange={(e) => onChange(e.target.value === "" ? NaN : Number(e.target.value))}
      />
    </label>
  );
}

export function Calculator({ spec }: { spec: CalcSpec }) {
  const [vals, setVals] = useState<Record<string, number>>(() =>
    Object.fromEntries(spec.fields.map((f) => [f.key, f.default])),
  );

  const anyNaN = spec.fields.some((f) => f.kind === "num" && !Number.isFinite(vals[f.key]!));
  const outputs = anyNaN ? [] : spec.compute(vals);

  function reset() {
    setVals(Object.fromEntries(spec.fields.map((f) => [f.key, f.default])));
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="card p-5">
        <p className="mb-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{spec.blurb}</p>
        <div className="space-y-3">
          {spec.fields.map((f) => (
            <FieldInput
              key={f.key}
              field={f}
              value={vals[f.key]!}
              onChange={(v) => setVals((prev) => ({ ...prev, [f.key]: v }))}
            />
          ))}
        </div>
        <button type="button" className="btn btn-ghost mt-4 text-sm" onClick={reset}>
          Reset to example
        </button>
      </div>

      <div className="card bg-slate-50 p-5 dark:bg-slate-900/40">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Result</h2>
        {anyNaN ? (
          <p className="text-sm text-slate-500">Fill in every field to see the result.</p>
        ) : (
          <dl className="space-y-3">
            {outputs.map((o, i) => (
              <div
                key={i}
                className={o.strong ? "rounded-xl bg-white p-3 shadow-sm dark:bg-slate-800" : ""}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <dt
                    className={`text-sm ${
                      o.strong
                        ? "font-semibold text-slate-900 dark:text-white"
                        : "text-slate-600 dark:text-slate-300"
                    }`}
                  >
                    {o.label}
                  </dt>
                  <dd
                    className={`text-right font-mono tabular-nums ${
                      o.strong ? "text-lg font-bold" : "text-sm"
                    } ${o.tone ? toneClass[o.tone] : "text-slate-900 dark:text-white"}`}
                  >
                    {o.value}
                  </dd>
                </div>
                {o.hint ? <p className="mt-0.5 text-xs text-slate-400">{o.hint}</p> : null}
              </div>
            ))}
          </dl>
        )}
        {spec.reference ? (
          <p className="mt-4 border-t border-slate-200 pt-3 text-xs leading-relaxed text-slate-500 dark:border-slate-700">
            {spec.reference}
          </p>
        ) : null}
      </div>
    </div>
  );
}
