/**
 * Shared helpers for writing banks and generators: standard component values,
 * human-friendly quantity text, and tiny SVG schematics that use currentColor so
 * they read in light and dark themes.
 */
import type { Rng } from "../types.ts";
import { pick } from "../rng.ts";
import { sigfig } from "../format.ts";

/** E12 preferred resistor values (one decade). */
export const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82] as const;

/** A standard resistor value in ohms between 10 Ω and ~82 kΩ (decade chosen from `decades`, 0 → 10–82 Ω). */
export function stdResistor(rand: Rng, decades: readonly number[] = [0, 1, 2]): number {
  return pick(rand, E12) * 10 ** pick(rand, decades);
}

/** 4700 → "4.7 kΩ", 220 → "220 Ω", 1.5e6 → "1.5 MΩ". */
export function ohms(r: number): string {
  if (r >= 1e6) return `${sigfig(r / 1e6, 3)} MΩ`;
  if (r >= 1e3) return `${sigfig(r / 1e3, 3)} kΩ`;
  return `${sigfig(r, 3)} Ω`;
}

/** Engineering-prefix text for prompts: amps(0.012) → "12 mA". */
export function si(v: number, unit: string, sig = 3): string {
  const a = Math.abs(v);
  const [f, p] = a === 0 ? [1, ""] : a >= 1e6 ? [1e-6, "M"] : a >= 1e3 ? [1e-3, "k"] : a >= 1 ? [1, ""] : a >= 1e-3 ? [1e3, "m"] : a >= 1e-6 ? [1e6, "µ"] : [1e9, "n"];
  return `${sigfig(v * f, sig)} ${p}${unit}`;
}

/** Signed number with a real minus sign. */
export const signed = (x: number, sig = 3) => (x < 0 ? `−${sigfig(-x, sig)}` : sigfig(x, sig));

/** 0.1875 → "3/16" (exact for denominators up to `maxDen`; otherwise 3 sig figs). */
export function fraction(x: number, maxDen = 256): string {
  if (x === 0) return "0";
  if (x === 1) return "1";
  for (let d = 2; d <= maxDen; d++) {
    const n = Math.round(x * d);
    if (Math.abs(n / d - x) < 1e-9) return `${n}/${d}`;
  }
  return sigfig(x, 3);
}

/* ------------------------------ SVG schematics ------------------------------ */

const S = 'stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round"';
const T = 'fill="currentColor" font-family="ui-sans-serif,system-ui,sans-serif" font-size="13"';

export const svgWrap = (w: number, h: number, body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`;

export const line = (x1: number, y1: number, x2: number, y2: number) => `<path d="M${x1} ${y1}L${x2} ${y2}" ${S}/>`;
export const text = (x: number, y: number, s: string, anchor: "start" | "middle" | "end" = "middle") =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" ${T}>${s.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</text>`;
export const dot = (x: number, y: number) => `<circle cx="${x}" cy="${y}" r="3" fill="currentColor"/>`;

/** Horizontal resistor centred between x1 and x2 at height y (zigzag 48 px long). */
export function resH(x1: number, x2: number, y: number, label?: string): string {
  const c = (x1 + x2) / 2;
  const a = c - 24;
  const pts = [0, 4, 12, 20, 28, 36, 44, 48].map((dx, i) => `${a + dx} ${i === 0 || i === 7 ? y : y + (i % 2 ? -7 : 7)}`);
  return line(x1, y, a, y) + `<path d="M${pts.join("L")}" ${S}/>` + line(a + 48, y, x2, y) + (label ? text(c, y - 14, label) : "");
}

/** Vertical resistor centred between y1 and y2 at x. */
export function resV(x: number, y1: number, y2: number, label?: string, side: "left" | "right" = "right"): string {
  const c = (y1 + y2) / 2;
  const a = c - 24;
  const pts = [0, 4, 12, 20, 28, 36, 44, 48].map((dy, i) => `${i === 0 || i === 7 ? x : x + (i % 2 ? -7 : 7)} ${a + dy}`);
  return (
    line(x, y1, x, a) +
    `<path d="M${pts.join("L")}" ${S}/>` +
    line(x, a + 48, x, y2) +
    (label ? (side === "right" ? text(x + 14, c + 4, label, "start") : text(x - 14, c + 4, label, "end")) : "")
  );
}

/** Vertical battery between y1 (top, + terminal) and y2 at x. */
export function battV(x: number, y1: number, y2: number, label?: string, side: "left" | "right" = "left"): string {
  const c = (y1 + y2) / 2;
  return (
    line(x, y1, x, c - 4) +
    line(x - 14, c - 4, x + 14, c - 4) +
    `<path d="M${x - 7} ${c + 4}L${x + 7} ${c + 4}" stroke="currentColor" stroke-width="4"/>` +
    line(x, c + 4, x, y2) +
    text(x + (side === "left" ? -18 : 18), c - 8, "+", side === "left" ? "end" : "start") +
    (label ? text(x + (side === "left" ? -18 : 18), c + 14, label, side === "left" ? "end" : "start") : "")
  );
}
