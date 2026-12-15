"use client";

/**
 * Small Apple-style controls shared across the app: a segmented control for
 * picking one of a few options, a switch for on/off settings, and the round
 * selection mark used in multi-select lists.
 */

export interface SegmentOption<T> {
  value: T;
  label: React.ReactNode;
  title?: string;
}

/** One-of-n picker: a grey track with the chosen segment raised in white. */
export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  label,
  className = "",
  stretch = false,
}: {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  className?: string;
  /** Fill the container, segments sharing the width equally. */
  stretch?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={`${stretch ? "flex" : "inline-flex"} max-w-full gap-0.5 overflow-x-auto rounded-[10px] bg-black/[0.06] p-0.5 dark:bg-white/[0.1] ${className}`}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={on}
            title={o.title}
            onClick={() => onChange(o.value)}
            className={`${stretch ? "flex-1" : ""} shrink-0 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-[13px] font-medium tabular-nums transition-[background-color,color,box-shadow] duration-150 ${
              on
                ? "bg-white text-zinc-900 shadow-[0_1px_3px_rgba(0,0,0,0.12),0_0_0_0.5px_rgba(0,0,0,0.04)] dark:bg-zinc-600 dark:text-white"
                : "text-zinc-600 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-white"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** On/off switch (a real checkbox underneath, so forms and keyboards work). */
export function Switch({
  checked,
  onChange,
  label,
  className = "",
}: {
  checked: boolean;
  onChange: (on: boolean) => void;
  label?: string;
  className?: string;
}) {
  return (
    <span className={`relative inline-flex h-[26px] w-[44px] shrink-0 ${className}`}>
      <input
        type="checkbox"
        role="switch"
        aria-label={label}
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer absolute inset-0 z-10 m-0 cursor-pointer appearance-none rounded-full outline-none"
      />
      <span
        aria-hidden
        className="absolute inset-0 rounded-full bg-black/[0.12] transition-colors duration-200 peer-checked:bg-emerald-500 peer-focus-visible:ring-4 peer-focus-visible:ring-brand-500/30 dark:bg-white/[0.16]"
      />
      <span
        aria-hidden
        className="absolute left-[2px] top-[2px] size-[22px] rounded-full bg-white shadow-[0_2px_4px_rgba(0,0,0,0.18)] transition-transform duration-200 ease-[cubic-bezier(0.3,0.7,0.4,1)] peer-checked:translate-x-[18px]"
      />
    </span>
  );
}

/** Round selection mark for multi-select rows (empty ring, or a filled blue check). */
export function SelectMark({ on, className = "" }: { on: boolean; className?: string }) {
  return (
    <span
      aria-hidden
      className={`grid size-[22px] shrink-0 place-items-center rounded-full transition-colors ${
        on ? "bg-brand-600 text-white" : "ring-[1.5px] ring-inset ring-zinc-300 dark:ring-zinc-600"
      } ${className}`}
    >
      {on && (
        <svg viewBox="0 0 12 12" className="size-3" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
          <path d="m2.5 6.2 2.4 2.3 4.6-5" />
        </svg>
      )}
    </span>
  );
}
