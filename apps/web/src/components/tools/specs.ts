/**
 * Data-driven specs for the build/hands-on event tools: score calculators and
 * design calculators (rendered by Calculator.tsx) and trial logs (TrialLog.tsx).
 * Compute functions mirror the physics used by the question-bank generators, so
 * the calculators and the worked problems always agree. Pure data — the app and
 * the demo both render from here.
 */

const G = 9.81;
const RHO = 1.2; // kg/m³

/** 3-significant-figure display with thousands separators. */
export function sf(x: number, n = 3): string {
  if (!Number.isFinite(x)) return "—";
  if (x === 0) return "0";
  const digits = Math.floor(Math.log10(Math.abs(x))) + 1;
  const places = Math.max(0, Math.min(6, n - digits));
  return x.toLocaleString("en-US", { maximumFractionDigits: places });
}

export type Field =
  | { kind: "num"; key: string; label: string; unit?: string; default: number; step?: number; min?: number; max?: number }
  | { kind: "select"; key: string; label: string; options: { label: string; value: number }[]; default: number }
  | { kind: "toggle"; key: string; label: string; default: number; on?: string; off?: string };

export interface Out {
  label: string;
  value: string;
  /** Emphasize this row (the headline result). */
  strong?: boolean;
  hint?: string;
  tone?: "good" | "warn" | "bad";
}

export interface CalcSpec {
  title: string;
  blurb: string;
  fields: Field[];
  compute: (v: Record<string, number>) => Out[];
  /** Short formula / rules reference under the result. */
  reference?: string;
}

/* ------------------------------------------------------------------ */
/* Calculators                                                         */
/* ------------------------------------------------------------------ */

export const CALCS: Record<string, CalcSpec> = {
  /* -------------------------------- Boomilever -------------------------------- */
  "boomilever:score": {
    title: "Boomilever score calculator",
    blurb: "Score = (Load Supported + Bonus) ÷ Mass. The bonus (+7,500 g) counts only if the structure contacts the wall above the 10 cm line and holds the full 15 kg.",
    fields: [
      { kind: "num", key: "load", label: "Load supported", unit: "g", default: 15000, step: 100, min: 0 },
      { kind: "toggle", key: "bonus", label: "Earned the bonus (10 cm contact + full 15 kg)", default: 1 },
      { kind: "num", key: "mass", label: "Structure mass", unit: "g", default: 14.2, step: 0.1, min: 0.1 },
    ],
    compute: (v) => {
      const scored = v.load! + (v.bonus ? 7500 : 0);
      const score = scored / v.mass!;
      return [
        { label: "Scored load", value: `${sf(scored)} g`, hint: v.bonus ? "Includes the +7,500 g bonus" : "No bonus" },
        { label: "Score", value: sf(score, 4), strong: true, hint: "Higher wins. First tiebreaker is lower mass." },
      ];
    },
    reference: "Score = (Load + Bonus) ÷ Mass. Tiebreakers: lower mass, then closest estimated load.",
  },
  "boomilever:buckling": {
    title: "Euler buckling calculator",
    blurb: "Critical load of a slender compression member: P_cr = π²EI / (KL)². Orient the member so its larger dimension (h) resists buckling, and brace it to shorten L.",
    fields: [
      { kind: "num", key: "E", label: "Young's modulus E", unit: "GPa", default: 4, step: 0.5, min: 0.1 },
      { kind: "num", key: "b", label: "Width b", unit: "mm", default: 4, step: 0.5, min: 0.1 },
      { kind: "num", key: "h", label: "Depth h (bending direction)", unit: "mm", default: 5, step: 0.5, min: 0.1 },
      { kind: "num", key: "L", label: "Unbraced length L", unit: "cm", default: 25, step: 1, min: 1 },
      { kind: "select", key: "K", label: "End condition", options: [{ label: "Pinned (K = 1.0)", value: 1 }, { label: "Fixed (K = 0.5)", value: 0.5 }], default: 1 },
    ],
    compute: (v) => {
      const I = (v.b! * v.h! ** 3) / 12; // mm⁴
      const Pcr = (Math.PI ** 2 * v.E! * 1e9 * (I * 1e-12)) / (v.K! * (v.L! / 100)) ** 2;
      return [
        { label: "Second moment of area I", value: `${sf(I)} mm⁴`, hint: "I = b·h³/12" },
        { label: "Critical buckling load P_cr", value: `${sf(Pcr)} N`, strong: true },
        { label: "Halve L (add a mid-brace)", value: `${sf(Pcr * 4)} N`, hint: "P_cr ∝ 1/L², so halving L quadruples it" },
      ];
    },
    reference: "P_cr = π²EI/(KL)², I = b·h³/12. Balsa E ≈ 1–6 GPa; basswood ≈ 10 GPa.",
  },

  /* ------------------------------ Electric Vehicle ------------------------------ */
  "electric-vehicle:score": {
    title: "Run score calculator",
    blurb: "Run Score = 100 + Distance + Time + Bonuses + Penalties. Low score wins, so drive every term down.",
    fields: [
      { kind: "num", key: "veh", label: "Vehicle distance (MP to Target)", unit: "cm", default: 4, step: 0.1, min: 0 },
      { kind: "num", key: "bottle", label: "Bottle distance (to Bottle Line)", unit: "cm", default: 2.5, step: 0.1, min: 0 },
      { kind: "toggle", key: "past", label: "Bottle fully past the Bottle Line", default: 1 },
      { kind: "num", key: "target", label: "Target Time", unit: "s", default: 14, step: 0.1, min: 0 },
      { kind: "num", key: "run", label: "Run Time", unit: "s", default: 14.2, step: 0.01, min: 0 },
      { kind: "num", key: "pusher", label: "Pusher widest opening", unit: "cm", default: 12, step: 0.1, min: 0 },
    ],
    compute: (v) => {
      const dist = 2 * v.veh! + 1 * v.bottle!;
      const time = 0.5 * Math.abs(v.target! - v.run!);
      const botBonus = v.past ? -20 : 0;
      const push = (v.pusher! - 35) * 1.5;
      const total = 100 + dist + time + botBonus + push;
      return [
        { label: "Distance score", value: sf(dist), hint: "2 pt/cm vehicle + 1 pt/cm bottle" },
        { label: "Time score", value: sf(time), hint: "0.5 pt per second of error" },
        { label: "Bottle bonus", value: sf(botBonus) },
        { label: "Pusher bonus", value: sf(push), hint: "(opening − 35) × 1.5" },
        { label: "Run Score", value: sf(total, 4), strong: true, tone: "good", hint: "Lower is better" },
      ];
    },
    reference: "Run Score = 100 + 2·veh + 1·bottle + 0.5·|TT−run| − 20(if past) + (pusher−35)·1.5.",
  },
  "electric-vehicle:encoder": {
    title: "Wheel-encoder calculator",
    blurb: "distance = (counts ÷ counts-per-rev) × π × wheel diameter. Calibrate the effective wheel diameter against a measured run on the real floor.",
    fields: [
      { kind: "num", key: "dia", label: "Wheel diameter", unit: "mm", default: 65, step: 0.1, min: 1 },
      { kind: "num", key: "cpr", label: "Encoder counts per revolution", default: 120, step: 1, min: 1 },
      { kind: "num", key: "dist", label: "Target distance", unit: "m", default: 7, step: 0.01, min: 0 },
    ],
    compute: (v) => {
      const circ = Math.PI * v.dia!; // mm
      const counts = (v.dist! * 1000) / circ * v.cpr!;
      return [
        { label: "Wheel circumference", value: `${sf(circ)} mm`, hint: "π × diameter" },
        { label: "Revolutions", value: sf((v.dist! * 1000) / circ) },
        { label: "Encoder counts", value: `${sf(counts, 5)}`, strong: true, hint: "Round to the nearest whole count" },
      ];
    },
    reference: "counts = (distance ÷ circumference) × CPR. Put the encoder on a non-driven wheel to beat slip.",
  },

  /* --------------------------------- Hovercraft --------------------------------- */
  "hovercraft:score": {
    title: "Run score calculator",
    blurb: "Run Score = Distance + Time + Mass (max 100). High score wins. Carry all the nickels and complete every run, then compete on time accuracy.",
    fields: [
      { kind: "toggle", key: "complete", label: "Complete run (reached the finish)", default: 1 },
      { kind: "num", key: "target", label: "Target Time", unit: "s", default: 15, step: 0.5, min: 0.1 },
      { kind: "num", key: "run", label: "Run Time", unit: "s", default: 15.8, step: 0.01, min: 0 },
      { kind: "num", key: "rolls", label: "Nickel rolls carried (½ roll = 0.5)", default: 4.5, step: 0.5, min: 0 },
      { kind: "num", key: "loose", label: "Loose nickels carried", default: 20, step: 1, min: 0 },
      { kind: "num", key: "shortfall", label: "If incomplete: distance short of finish", unit: "cm", default: 0, step: 1, min: 0, max: 185 },
    ],
    compute: (v) => {
      const ms0 = Math.min(4 * v.rolls! + 0.1 * v.loose!, 20);
      if (v.complete) {
        const ts = Math.max(40 * (1 - Math.abs(v.run! - v.target!) / v.target!), 0);
        const total = 40 + ts + ms0;
        return [
          { label: "Distance score", value: "40", hint: "Complete run" },
          { label: "Time score", value: sf(ts), hint: "40 × (1 − |run − TT|/TT)" },
          { label: "Mass score", value: sf(ms0), hint: "4R + 0.1N, max 20" },
          { label: "Run Score", value: sf(total, 4), strong: true, tone: "good", hint: "Higher wins" },
        ];
      }
      const frac = Math.max(0, (185 - v.shortfall!) / 185);
      const ds = 40 * frac;
      const msI = ms0 * frac;
      return [
        { label: "Completion fraction", value: sf(frac), hint: "(185 − shortfall)/185" },
        { label: "Distance score", value: sf(ds) },
        { label: "Time score", value: "0", hint: "Incomplete runs get no time score" },
        { label: "Mass score", value: sf(msI) },
        { label: "Run Score", value: sf(ds + msI, 4), strong: true, tone: "warn" },
      ];
    },
    reference: "Complete: 40 + 40(1−|run−TT|/TT) + (4R+0.1N). Incomplete scales DS and MS by (185−short)/185, TS = 0.",
  },
  "hovercraft:pressure": {
    title: "Cushion pressure calculator",
    blurb: "A hovercraft needs just enough cushion pressure to hold its weight: P = W / A. A bigger footprint lowers the pressure a small fan must supply.",
    fields: [
      { kind: "num", key: "mass", label: "Loaded mass", unit: "kg", default: 1.2, step: 0.1, min: 0.01 },
      { kind: "num", key: "side", label: "Footprint (square side)", unit: "cm", default: 35, step: 1, min: 1 },
    ],
    compute: (v) => {
      const A = (v.side! / 100) ** 2;
      const W = v.mass! * G;
      const P = W / A;
      return [
        { label: "Weight", value: `${sf(W)} N` },
        { label: "Footprint area", value: `${sf(A)} m²` },
        { label: "Cushion pressure", value: `${sf(P)} Pa`, strong: true, hint: `≈ ${sf((P / 101325) * 100, 2)}% of atmospheric` },
      ];
    },
    reference: "P = W/A, W = mg. SO hovercraft cushions are ~100 Pa — a small fan can supply it if the skirt seals.",
  },

  /* --------------------------------- Wright Stuff --------------------------------- */
  "wright-stuff:wingload": {
    title: "Wing-loading calculator",
    blurb: "Wing loading = weight ÷ wing area. Low wing loading means slow flight and a low sink rate, so the plane stays up longer.",
    fields: [
      { kind: "num", key: "mass", label: "Airframe mass (no motor)", unit: "g", default: 8, step: 0.1, min: 0.1 },
      { kind: "num", key: "span", label: "Wing span", unit: "cm", default: 40, step: 1, min: 1 },
      { kind: "num", key: "chord", label: "Wing chord", unit: "cm", default: 12, step: 0.5, min: 1 },
    ],
    compute: (v) => {
      const areaDm2 = (v.span! * v.chord!) / 100;
      const wl = v.mass! / areaDm2;
      return [
        { label: "Wing area", value: `${sf(areaDm2)} dm² (${sf(v.span! * v.chord!)} cm²)` },
        { label: "Wing loading", value: `${sf(wl)} g/dm²`, strong: true, hint: "Lower is better for time aloft" },
      ];
    },
    reference: "Wing loading = mass ÷ area. The 8 g minimum with a big wing keeps this low on purpose.",
  },
  "wright-stuff:score": {
    title: "Flight score calculator",
    blurb: "Flight Score = best flight time × flight-log bonus. A complete log is free points.",
    fields: [
      { kind: "num", key: "time", label: "Best official flight time", unit: "s", default: 110, step: 0.1, min: 0 },
      { kind: "select", key: "bonus", label: "Flight log", options: [{ label: "Complete (×1.2)", value: 1.2 }, { label: "Partial (×1.1)", value: 1.1 }, { label: "None (×1.0)", value: 1.0 }], default: 1.2 },
    ],
    compute: (v) => [
      { label: "Flight Score", value: sf(v.time! * v.bonus!, 4), strong: true, hint: `${v.time} s × ${v.bonus}` },
      { label: "Points from the log alone", value: sf(v.time! * v.bonus! - v.time!), hint: "What the flight-log bonus is worth here" },
    ],
    reference: "Score = time × bonus (×1.2 complete / ×1.1 partial / ×1.0 none). Best of 2 official flights.",
  },

  /* ------------------------------ Ping Pong Parachute ------------------------------ */
  "ping-pong-parachute:terminal": {
    title: "Terminal velocity & descent",
    blurb: "The payload falls at terminal velocity, where drag balances weight: v = √(2mg / ρC_dA). A bigger, lighter canopy falls slower and stays up longer.",
    fields: [
      { kind: "num", key: "mass", label: "Payload mass (ball + chute)", unit: "g", default: 4, step: 0.1, min: 0.1 },
      { kind: "num", key: "dia", label: "Canopy diameter", unit: "cm", default: 50, step: 1, min: 1 },
      { kind: "select", key: "cd", label: "Drag coefficient C_d", options: [{ label: "0.75 (flat sheet)", value: 0.75 }, { label: "1.0", value: 1.0 }, { label: "1.2 (domed)", value: 1.2 }, { label: "1.5 (deep dome)", value: 1.5 }], default: 1.2 },
      { kind: "num", key: "peak", label: "Peak height (for descent time)", unit: "m", default: 6, step: 0.5, min: 0 },
    ],
    compute: (v) => {
      const A = Math.PI * (v.dia! / 200) ** 2;
      const vt = Math.sqrt((2 * (v.mass! / 1000) * G) / (RHO * v.cd! * A));
      return [
        { label: "Canopy area", value: `${sf(A)} m²` },
        { label: "Terminal velocity", value: `${sf(vt)} m/s`, strong: true },
        { label: "Descent time from peak", value: `${sf(v.peak! / vt)} s`, hint: "height ÷ terminal velocity" },
      ];
    },
    reference: "v = √(2mg/ρC_dA), ρ ≈ 1.2 kg/m³. Doubling area cuts speed by √2 (~29% slower).",
  },
  "ping-pong-parachute:score": {
    title: "Scored-time calculator",
    blurb: "Longest time aloft wins, but multipliers can slash it. Separate the payload, keep a complete log, and stay below the ceiling.",
    fields: [
      { kind: "num", key: "time", label: "Raw time aloft", unit: "s", default: 9.4, step: 0.01, min: 0 },
      { kind: "select", key: "mult", label: "Situation", options: [{ label: "Clean flight (×1.0)", value: 1.0 }, { label: "No separation (×0.90)", value: 0.9 }, { label: "Incomplete log (×0.85)", value: 0.85 }, { label: "No log (×0.70)", value: 0.7 }, { label: "Hit the ceiling (×0.25)", value: 0.25 }], default: 1.0 },
    ],
    compute: (v) => [
      { label: "Scored time", value: `${sf(v.time! * v.mult!, 4)} s`, strong: true, hint: `${v.time} s × ${v.mult}`, tone: v.mult! < 0.5 ? "bad" : v.mult! < 1 ? "warn" : "good" },
    ],
    reference: "Multipliers: no separation ×0.90, incomplete log ×0.85, no log ×0.70, ceiling hit ×0.25.",
  },

  /* ------------------------------- Mission Possible ------------------------------- */
  "mission-possible:ima": {
    title: "Mechanical advantage calculator",
    blurb: "Ideal mechanical advantage for the simple machines the rules require. Action vi needs an incline IMA > 2; action vii needs a pulley IMA ≥ 3.",
    fields: [
      { kind: "num", key: "inclineL", label: "Incline length", unit: "cm", default: 60, step: 1, min: 1 },
      { kind: "num", key: "inclineH", label: "Incline height", unit: "cm", default: 25, step: 1, min: 1 },
      { kind: "num", key: "effort", label: "Lever effort arm", unit: "cm", default: 40, step: 1, min: 1 },
      { kind: "num", key: "load", label: "Lever load arm", unit: "cm", default: 10, step: 1, min: 1 },
      { kind: "num", key: "strands", label: "Pulley supporting strands", default: 4, step: 1, min: 1 },
      { kind: "num", key: "circ", label: "Screw handle circumference", unit: "mm", default: 90, step: 1, min: 1 },
      { kind: "num", key: "pitch", label: "Screw pitch", unit: "mm", default: 3, step: 0.1, min: 0.1 },
    ],
    compute: (v) => {
      const inc = v.inclineL! / v.inclineH!;
      const lev = v.effort! / v.load!;
      const scr = v.circ! / v.pitch!;
      return [
        { label: "Inclined plane IMA", value: sf(inc), tone: inc > 2 ? "good" : "warn", hint: inc > 2 ? "Meets action vi (> 2)" : "Needs > 2 for action vi" },
        { label: "Lever IMA", value: sf(lev) },
        { label: "Pulley IMA", value: sf(v.strands!), tone: v.strands! >= 3 ? "good" : "warn", hint: v.strands! >= 3 ? "Meets action vii (≥ 3)" : "Needs ≥ 3 for action vii" },
        { label: "Screw IMA", value: sf(scr) },
      ];
    },
    reference: "Incline = L/H, lever = effort/load, pulley = supporting strands, screw = circumference/pitch.",
  },
  "mission-possible:score": {
    title: "Score estimator",
    blurb: "Points from actions, start, final action, running time and the water timer (ignoring documentation and size bonuses).",
    fields: [
      { kind: "num", key: "actions", label: "Unique scorable actions (max 12)", default: 10, step: 1, min: 0, max: 12 },
      { kind: "select", key: "start", label: "Start action", options: [{ label: "Quarter, after dime & nickel fail (200)", value: 200 }, { label: "Second coin (50)", value: 50 }, { label: "First coin (25)", value: 25 }], default: 200 },
      { kind: "num", key: "target", label: "Target Time", unit: "s", default: 60, step: 1, min: 1 },
      { kind: "num", key: "finish", label: "Actual finish time", unit: "s", default: 60, step: 1, min: 0 },
      { kind: "num", key: "water", label: "Water timer run time", unit: "s", default: 30, step: 1, min: 0 },
    ],
    compute: (v) => {
      const actionPts = 50 * Math.min(v.actions!, 12);
      let timePts: number;
      if (v.finish! <= v.target!) timePts = 2 * v.finish!;
      else if (v.finish! >= 2 * v.target!) timePts = 0;
      else timePts = 2 * v.target! - 2 * (v.finish! - v.target!);
      const water = Math.min(Math.floor(v.water!), v.target!);
      const total = actionPts + v.start! + 250 + timePts + water;
      return [
        { label: "Actions", value: `${actionPts}`, hint: "50 each" },
        { label: "Start + Final", value: `${v.start! + 250}`, hint: `start ${v.start} + final 250` },
        { label: "Running time", value: sf(timePts), hint: "2/s to TT, −2/s past" },
        { label: "Water timer bonus", value: `${water}`, hint: "1/s before TT" },
        { label: "Estimated total", value: sf(total, 5), strong: true, tone: "good" },
      ];
    },
    reference: "50/action + start + 250 final + running time (2/s to TT, −2/s past) + water timer (1/s before TT).",
  },

  /* -------------------------------- Engineering CAD -------------------------------- */
  "engineering-cad:score": {
    title: "Score estimator (IPS & IAS)",
    blurb: "Part score rewards matching the correct volume; assembly score rewards matching the center of mass. Both are relative-error based, so a near-zero CoM component is very sensitive.",
    fields: [
      { kind: "num", key: "your", label: "Your part volume", unit: "mm³", default: 10450, step: 1, min: 0 },
      { kind: "num", key: "correct", label: "Correct part volume", unit: "mm³", default: 10000, step: 1, min: 1 },
      { kind: "num", key: "ex", label: "CoM x error", unit: "%", default: 2, step: 0.1, min: 0 },
      { kind: "num", key: "ey", label: "CoM y error", unit: "%", default: 1, step: 0.1, min: 0 },
      { kind: "num", key: "ez", label: "CoM z error", unit: "%", default: 1, step: 0.1, min: 0 },
    ],
    compute: (v) => {
      const dv = (v.your! - v.correct!) / v.correct!;
      const ips = Math.max(0, 100 * (1 - Math.abs(dv)));
      const ias = Math.max(0, 100 * (1 - (v.ex! + v.ey! + v.ez!) / 100 / 3));
      return [
        { label: "Volume error", value: `${sf(dv * 100)}%` },
        { label: "Individual Part Score", value: sf(ips, 4), strong: true, tone: ips >= 95 ? "good" : "warn" },
        { label: "Individual Assembly Score", value: sf(ias, 4), strong: true, tone: ias >= 95 ? "good" : "warn" },
      ];
    },
    reference: "IPS = 100(1 − |Δvol|). IAS = 100(1 − |Δx|/3 − |Δy|/3 − |Δz|/3). Minimum 0 each.",
  },
  "engineering-cad:volume": {
    title: "Part volume calculator",
    blurb: "Volume of a rectangular block with an optional round through-hole. Check your model's Mass Properties against this before you submit.",
    fields: [
      { kind: "num", key: "l", label: "Length", unit: "mm", default: 40, step: 0.1, min: 0 },
      { kind: "num", key: "w", label: "Width", unit: "mm", default: 25, step: 0.1, min: 0 },
      { kind: "num", key: "h", label: "Height / thickness", unit: "mm", default: 10, step: 0.1, min: 0 },
      { kind: "num", key: "holeDia", label: "Through-hole ⌀ (0 for none)", unit: "mm", default: 0, step: 0.1, min: 0 },
    ],
    compute: (v) => {
      const box = v.l! * v.w! * v.h!;
      const hole = v.holeDia! > 0 ? Math.PI * (v.holeDia! / 2) ** 2 * v.h! : 0;
      return [
        { label: "Block volume", value: `${sf(box, 5)} mm³` },
        ...(hole > 0 ? [{ label: "Hole removed", value: `−${sf(hole, 4)} mm³`, hint: "πr²h through the thickness" }] : []),
        { label: "Part volume", value: `${sf(box - hole, 5)} mm³`, strong: true },
      ];
    },
    reference: "⌀ is a diameter, so r = ⌀/2. Watch units: 1 in³ = 25.4³ ≈ 16,387 mm³.",
  },
};

/* ------------------------------------------------------------------ */
/* Trial logs                                                          */
/* ------------------------------------------------------------------ */

export interface LogCol {
  key: string;
  label: string;
  /** Wider free-text column (e.g., notes). */
  wide?: boolean;
}

export interface LogSpec {
  title: string;
  blurb: string;
  storageKey: string;
  columns: LogCol[];
}

export const LOGS: Record<string, LogSpec> = {
  "boomilever:log": {
    title: "Test log",
    blurb: "Record every load test. Where it failed tells you where to add mass; where it never fails tells you where to cut mass.",
    storageKey: "sog.log.boomilever",
    columns: [
      { key: "mass", label: "Mass (g)" },
      { key: "depth", label: "Contact depth (cm)" },
      { key: "load", label: "Load held (g)" },
      { key: "fail", label: "Failed where", wide: true },
      { key: "change", label: "Change next", wide: true },
    ],
  },
  "electric-vehicle:log": {
    title: "Run log",
    blurb: "Log runs across the whole target range (5–9 m, 10–20 s, bottle 1–3 m) and both bottle start distances.",
    storageKey: "sog.log.electric-vehicle",
    columns: [
      { key: "targets", label: "D / T / B" },
      { key: "veh", label: "Veh dist (cm)" },
      { key: "bottle", label: "Bottle dist, past?" },
      { key: "time", label: "Run time (s)" },
      { key: "notes", label: "Notes", wide: true },
    ],
  },
  "hovercraft:log": {
    title: "Run log",
    blurb: "Build a calibration curve of speed setting vs run time at the full nickel load. Note the battery voltage every run.",
    storageKey: "sog.log.hovercraft",
    columns: [
      { key: "load", label: "Load" },
      { key: "setting", label: "Speed setting" },
      { key: "volts", label: "Battery (V)" },
      { key: "time", label: "Run time (s)" },
      { key: "notes", label: "Notes", wide: true },
    ],
  },
  "wright-stuff:log": {
    title: "Flight log",
    blurb: "A complete log needs 10+ flights with 6+ parameters (motor size, launch turns/torque, time are required). Use it to find the best winding for the ceiling.",
    storageKey: "sog.log.wright-stuff",
    columns: [
      { key: "motor", label: "Motor (in × width)" },
      { key: "turns", label: "Turns at launch" },
      { key: "time", label: "Time (s)" },
      { key: "left", label: "Turns left" },
      { key: "peak", label: "Peak height" },
      { key: "notes", label: "Notes", wide: true },
    ],
  },
  "ping-pong-parachute:log": {
    title: "Flight log",
    blurb: "A complete log needs 10+ flights with 5+ parameters (pressure, estimated peak height, time are required). Graph peak height vs pressure to pick your launch pressure.",
    storageKey: "sog.log.ping-pong-parachute",
    columns: [
      { key: "psi", label: "Pressure (psi)" },
      { key: "peak", label: "Est. peak (ft)" },
      { key: "time", label: "Time aloft (s)" },
      { key: "chute", label: "Chute dia (cm)" },
      { key: "notes", label: "Notes", wide: true },
    ],
  },
};
