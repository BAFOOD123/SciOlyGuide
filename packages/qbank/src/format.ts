/** Number formatting and parsing for calculation questions. */

const SUP: Record<string, string> = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
const UNSUP: Record<string, string> = Object.fromEntries(Object.entries(SUP).map(([k, v]) => [v, k]));

export function superscript(n: number | string): string {
  return String(n)
    .split("")
    .map((c) => SUP[c] ?? c)
    .join("");
}

/**
 * Format to `sig` significant figures. Uses scientific notation (with × 10ⁿ)
 * for very large or very small magnitudes.
 */
export function sigfig(x: number, sig = 3): string {
  if (!Number.isFinite(x)) return String(x);
  if (x === 0) return "0";
  const mag = Math.floor(Math.log10(Math.abs(x)));
  if (mag >= 6 || mag <= -4) {
    const m = x / 10 ** mag;
    let mant = Number(m.toPrecision(sig));
    let e = mag;
    if (Math.abs(mant) >= 10) {
      mant /= 10;
      e += 1;
    }
    return `${trimZeros(mant.toFixed(Math.max(0, sig - 1)), sig)} × 10${superscript(e)}`;
  }
  const s = Number(x.toPrecision(sig));
  // Show trailing zeros only after a decimal point (avoid "4.20" style noise for integers).
  const decimals = Math.max(0, sig - 1 - mag);
  const out = s.toFixed(decimals);
  return withCommas(trimZeros(out, sig));
}

/** Keep the significant zeros required by `sig`, drop the rest. */
function trimZeros(s: string, _sig: number): string {
  if (!s.includes(".")) return s;
  return s.replace(/\.?0+$/, "");
}

function withCommas(s: string): string {
  const [int = "", dec] = s.split(".");
  const neg = int.startsWith("-");
  const digits = neg ? int.slice(1) : int;
  const grouped = digits.length > 4 ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",") : digits;
  return (neg ? "-" : "") + grouped + (dec !== undefined ? "." + dec : "");
}

/** Fixed decimals, trailing zeros dropped. */
export function fixed(x: number, places: number): string {
  return withCommas(trimZeros(x.toFixed(places), 0));
}

export function withUnit(text: string, unit?: string): string {
  if (!unit) return text;
  if (unit === "%" || unit === "°" || unit.startsWith("°")) return text + unit;
  return `${text} ${unit}`;
}

/**
 * Parse a typed number: "4.2e5", "4.2x10^5", "4.2 × 10⁵", "420,000", "1/3", "-0.5 V".
 * Returns NaN when it can't be read.
 */
export function parseNumber(input: string): number {
  let s = input.trim().toLowerCase();
  if (!s) return NaN;
  s = s.replace(/[⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (m) => "^" + [...m].map((c) => UNSUP[c] ?? c).join(""));
  s = s.replace(/−/g, "-").replace(/,/g, "").replace(/\s+/g, "").replace(/^(-?)\$/, "$1");
  s = s.replace(/(\d)(?:×|x|\*|·)10\^?\(?(-?\d+)\)?/, "$1e$2");
  s = s.replace(/^10\^\(?(-?\d+)\)?/, "1e$1");
  const frac = s.match(/^(-?\d+(?:\.\d+)?)\/(\d+(?:\.\d+)?)/);
  if (frac) return Number(frac[1]) / Number(frac[2]);
  const m = s.match(/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/);
  if (!m) return NaN;
  return Number(m[0]);
}

export function numericMatches(input: string, value: number, tol: number): boolean {
  const x = parseNumber(input);
  if (!Number.isFinite(x)) return false;
  if (value === 0) return Math.abs(x) <= (tol || 1e-9);
  return Math.abs(x - value) <= Math.abs(value) * tol + 1e-12;
}

/** Normalize free text for answer matching. */
export function normalizeText(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’'`"“”]/g, "")
    .replace(/[^a-z0-9+\-./ ]+/g, " ")
    .replace(/\b(the|a|an)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function textMatches(input: string, accept: readonly string[]): boolean {
  const n = normalizeText(input);
  if (!n) return false;
  return accept.some((a) => {
    const t = normalizeText(a);
    return t === n || t.replace(/s$/, "") === n.replace(/s$/, "") || t.replace(/[\s-]/g, "") === n.replace(/[\s-]/g, "");
  });
}
