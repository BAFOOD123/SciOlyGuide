/**
 * Circuit Lab: reading resistor color bands (IEC 60062). 4-band resistors use
 * two digits, 5-band (precision) resistors three; then a multiplier and a
 * tolerance band.
 */
import { mulberry32, type Rng } from "@sciolyguide/qbank";

export interface BandColor {
  name: string;
  hex: string;
  digit?: number;
  /** Power of ten for the multiplier band. */
  exp?: number;
  /** Tolerance in percent. */
  tol?: number;
}

export const COLORS: Record<string, BandColor> = {
  black: { name: "Black", hex: "#1d1d1f", digit: 0, exp: 0 },
  brown: { name: "Brown", hex: "#7b4a2a", digit: 1, exp: 1, tol: 1 },
  red: { name: "Red", hex: "#d8322c", digit: 2, exp: 2, tol: 2 },
  orange: { name: "Orange", hex: "#f07f1d", digit: 3, exp: 3 },
  yellow: { name: "Yellow", hex: "#f5cf16", digit: 4, exp: 4 },
  green: { name: "Green", hex: "#2f9a45", digit: 5, exp: 5, tol: 0.5 },
  blue: { name: "Blue", hex: "#2160d0", digit: 6, exp: 6, tol: 0.25 },
  violet: { name: "Violet", hex: "#8a46c4", digit: 7, tol: 0.1 },
  grey: { name: "Grey", hex: "#8e8e93", digit: 8 },
  white: { name: "White", hex: "#f7f7f7", digit: 9 },
  gold: { name: "Gold", hex: "#c8a034", exp: -1, tol: 5 },
  silver: { name: "Silver", hex: "#c3c4cc", exp: -2, tol: 10 },
};

const DIGIT_NAMES = ["black", "brown", "red", "orange", "yellow", "green", "blue", "violet", "grey", "white"];

/** Standard E12 and E24 / E96-style significant figures. */
const E12 = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];
const E24_EXTRA = [11, 13, 16, 20, 24, 30, 36, 43, 51, 62, 75, 91];
const E96_SAMPLE = [100, 102, 105, 110, 115, 121, 127, 133, 140, 147, 150, 162, 174, 187, 200, 221, 237, 249, 274, 301, 332, 357, 383, 402, 432, 475, 499, 536, 562, 604, 649, 681, 732, 750, 806, 845, 909, 953];

export interface Resistor {
  bands: string[]; // color keys, left to right
  ohms: number;
  tol: number;
}

const pick = <T>(rand: Rng, xs: readonly T[]) => xs[Math.floor(rand() * xs.length)]!;

export function makeResistor(seed: number, fiveBand: boolean): Resistor {
  const rand = mulberry32(seed);
  if (!fiveBand) {
    const sig = pick(rand, rand() < 0.7 ? E12 : E24_EXTRA);
    const exp = pick(rand, [-1, 0, 1, 1, 2, 2, 3, 3, 4, 5]);
    const tol = pick(rand, [5, 5, 5, 10, 1, 2]);
    const tolColor = Object.keys(COLORS).find((k) => COLORS[k]!.tol === tol)!;
    const expColor = Object.keys(COLORS).find((k) => COLORS[k]!.exp === exp)!;
    const bands = [DIGIT_NAMES[Math.floor(sig / 10)]!, DIGIT_NAMES[sig % 10]!, expColor, tolColor];
    return { bands, ohms: round(sig * 10 ** exp), tol };
  }
  const sig = pick(rand, E96_SAMPLE);
  const exp = pick(rand, [-1, 0, 0, 1, 1, 2, 2, 3]);
  const tol = pick(rand, [1, 1, 1, 2, 0.5, 0.25, 0.1]);
  const tolColor = Object.keys(COLORS).find((k) => COLORS[k]!.tol === tol)!;
  const expColor = Object.keys(COLORS).find((k) => COLORS[k]!.exp === exp)!;
  const d = String(sig).split("").map(Number);
  const bands = [DIGIT_NAMES[d[0]!]!, DIGIT_NAMES[d[1]!]!, DIGIT_NAMES[d[2]!]!, expColor, tolColor];
  return { bands, ohms: round(sig * 10 ** exp), tol };
}

const round = (x: number) => Math.round(x * 1000) / 1000;

/** "4.7 kΩ", "100 Ω", "2.2 MΩ". */
export function formatOhms(ohms: number): string {
  const [v, unit] = ohms >= 1e6 ? [ohms / 1e6, "MΩ"] : ohms >= 1e3 ? [ohms / 1e3, "kΩ"] : [ohms, "Ω"];
  return `${String(round(v))} ${unit}`;
}

/**
 * Parse a typed resistance: 4700, 4.7k, 4k7, 4.7 kΩ, 4.7kohm, 2M2, 470R, 0.47.
 * Returns ohms, or NaN.
 */
export function parseOhms(input: string): number {
  const s = input.trim().toLowerCase().replace(/\s+/g, "").replace(/ω|ohms?$/g, "");
  const rkm = /^(\d+)([rkmg])(\d+)$/.exec(s);
  if (rkm) return Number(`${rkm[1]}.${rkm[3]}`) * mult(rkm[2]!);
  const m = /^(\d*\.?\d+)([rkmg]?)$/.exec(s);
  if (!m) return NaN;
  return Number(m[1]) * mult(m[2]!);
}

function mult(u: string): number {
  return u === "k" ? 1e3 : u === "m" ? 1e6 : u === "g" ? 1e9 : 1;
}

export const sameOhms = (a: number, b: number) => Math.abs(a - b) <= Math.max(1e-9, Math.abs(b) * 1e-6);
