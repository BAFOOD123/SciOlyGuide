/**
 * Forensics qualitative analysis: the 15 white powders and what each common
 * bench test shows. Observations are the typical classroom results (and match
 * the Forensics question bank); a tournament's reagents can differ slightly,
 * so always trust your own controls on the day.
 */

export type PowderTest = "water" | "iodine" | "hcl" | "benedicts" | "flame" | "naoh" | "ph" | "heat";

export const POWDER_TESTS: { id: PowderTest; label: string; how: string }[] = [
  { id: "water", label: "Water", how: "Stir a little into water. Does it dissolve? Any temperature change?" },
  { id: "iodine", label: "Iodine", how: "Add a drop of iodine solution to the dry powder." },
  { id: "hcl", label: "HCl", how: "Add a few drops of dilute hydrochloric acid. Watch for fizzing and smell (waft)." },
  { id: "benedicts", label: "Benedict's", how: "Dissolve, add Benedict's solution and heat in a hot water bath for a few minutes." },
  { id: "flame", label: "Flame test", how: "Clean the wire in HCl, dip it in the powder and hold it in the flame." },
  { id: "naoh", label: "NaOH", how: "Dissolve, add dilute sodium hydroxide and warm gently. Look for a precipitate; waft for a smell." },
  { id: "ph", label: "pH paper", how: "Dissolve in water and touch the solution to pH paper." },
  { id: "heat", label: "Heat", how: "Heat a small amount in a test tube or on a spatula." },
];

export interface Powder {
  id: string;
  name: string;
  formula: string;
  results: Record<PowderTest, string>;
  /** The one or two results that pin it down. */
  key: string;
}

const NONE = "No change: the brown iodine color stays.";
const NO_FIZZ = "No reaction.";
const BEN_NEG = "Stays blue (negative).";
const NAOH_NONE = "No visible change.";
const NO_COLOR_HEAT = "No visible change.";

export const POWDERS: Powder[] = [
  {
    id: "nac2h3o2",
    name: "Sodium acetate",
    formula: "NaC₂H₃O₂",
    results: {
      water: "Dissolves completely.",
      iodine: NONE,
      hcl: "No fizzing, but a vinegar smell (acetic acid forms).",
      benedicts: BEN_NEG,
      flame: "Bright yellow-orange (sodium).",
      naoh: NAOH_NONE,
      ph: "About 8 to 9 (basic).",
      heat: "Melts.",
    },
    key: "Yellow flame plus a vinegar smell with HCl.",
  },
  {
    id: "nahco3",
    name: "Sodium hydrogen carbonate",
    formula: "NaHCO₃",
    results: {
      water: "Dissolves.",
      iodine: NONE,
      hcl: "Fizzes vigorously (CO₂).",
      benedicts: BEN_NEG,
      flame: "Bright yellow-orange (sodium).",
      naoh: NAOH_NONE,
      ph: "About 8 (weakly basic).",
      heat: "Decomposes, giving off CO₂ and water vapor.",
    },
    key: "Soluble, fizzes with HCl, yellow flame, pH about 8.",
  },
  {
    id: "nacl",
    name: "Sodium chloride",
    formula: "NaCl",
    results: {
      water: "Dissolves. Cubic crystals under a hand lens.",
      iodine: NONE,
      hcl: NO_FIZZ,
      benedicts: BEN_NEG,
      flame: "Bright yellow-orange (sodium).",
      naoh: NAOH_NONE,
      ph: "About 7 (neutral).",
      heat: "No visible change (may crackle).",
    },
    key: "Yellow flame, neutral, no reaction with HCl; cubic crystals.",
  },
  {
    id: "na2co3",
    name: "Sodium carbonate",
    formula: "Na₂CO₃",
    results: {
      water: "Dissolves.",
      iodine: NONE,
      hcl: "Fizzes (CO₂).",
      benedicts: BEN_NEG,
      flame: "Bright yellow-orange (sodium).",
      naoh: NAOH_NONE,
      ph: "About 11 (strongly basic).",
      heat: NO_COLOR_HEAT,
    },
    key: "Soluble, fizzes with HCl, yellow flame, pH about 11.",
  },
  {
    id: "licl",
    name: "Lithium chloride",
    formula: "LiCl",
    results: {
      water: "Dissolves, and the water warms noticeably.",
      iodine: NONE,
      hcl: NO_FIZZ,
      benedicts: BEN_NEG,
      flame: "Crimson red.",
      naoh: NAOH_NONE,
      ph: "About 7 (neutral).",
      heat: NO_COLOR_HEAT,
    },
    key: "Crimson flame.",
  },
  {
    id: "kcl",
    name: "Potassium chloride",
    formula: "KCl",
    results: {
      water: "Dissolves.",
      iodine: NONE,
      hcl: NO_FIZZ,
      benedicts: BEN_NEG,
      flame: "Lilac (pale violet); clearest through cobalt blue glass.",
      naoh: NAOH_NONE,
      ph: "About 7 (neutral).",
      heat: NO_COLOR_HEAT,
    },
    key: "Lilac flame.",
  },
  {
    id: "cano3",
    name: "Calcium nitrate",
    formula: "Ca(NO₃)₂",
    results: {
      water: "Dissolves readily.",
      iodine: NONE,
      hcl: NO_FIZZ,
      benedicts: BEN_NEG,
      flame: "Orange-red (brick red).",
      naoh: "White precipitate.",
      ph: "About 6 to 7.",
      heat: "Melts.",
    },
    key: "Orange-red flame and very soluble.",
  },
  {
    id: "caso4",
    name: "Calcium sulfate",
    formula: "CaSO₄",
    results: {
      water: "Only slightly soluble: most stays as a chalky solid.",
      iodine: NONE,
      hcl: NO_FIZZ,
      benedicts: BEN_NEG,
      flame: "Orange-red (brick red).",
      naoh: "Slight white cloudiness at most.",
      ph: "About 7 (neutral).",
      heat: NO_COLOR_HEAT,
    },
    key: "Orange-red flame, barely dissolves, no fizz with HCl.",
  },
  {
    id: "caco3",
    name: "Calcium carbonate",
    formula: "CaCO₃",
    results: {
      water: "Insoluble: settles out.",
      iodine: NONE,
      hcl: "Fizzes (CO₂) as it dissolves.",
      benedicts: BEN_NEG,
      flame: "Orange-red (brick red).",
      naoh: "Too little dissolves to test.",
      ph: "Too little dissolves to read reliably.",
      heat: NO_COLOR_HEAT,
    },
    key: "Insoluble but fizzes with HCl; orange-red flame.",
  },
  {
    id: "starch",
    name: "Cornstarch",
    formula: "(C₆H₁₀O₅)ₙ",
    results: {
      water: "Does not dissolve in cold water: a cloudy suspension.",
      iodine: "Turns blue-black.",
      hcl: NO_FIZZ,
      benedicts: BEN_NEG,
      flame: "No characteristic color; the sample burns.",
      naoh: NAOH_NONE,
      ph: "About 7 (neutral).",
      heat: "Chars black with a burnt-toast smell.",
    },
    key: "Blue-black with iodine.",
  },
  {
    id: "glucose",
    name: "Glucose",
    formula: "C₆H₁₂O₆",
    results: {
      water: "Dissolves.",
      iodine: NONE,
      hcl: NO_FIZZ,
      benedicts: "Green, then yellow, then an orange-red precipitate (positive).",
      flame: "No characteristic color; the sample burns.",
      naoh: NAOH_NONE,
      ph: "About 7 (neutral).",
      heat: "Melts, then chars black with a caramel smell.",
    },
    key: "Positive Benedict's test.",
  },
  {
    id: "sucrose",
    name: "Sucrose",
    formula: "C₁₂H₂₂O₁₁",
    results: {
      water: "Dissolves.",
      iodine: NONE,
      hcl: NO_FIZZ,
      benedicts: BEN_NEG,
      flame: "No characteristic color; the sample burns.",
      naoh: NAOH_NONE,
      ph: "About 7 (neutral).",
      heat: "Melts, then chars black with a caramel smell.",
    },
    key: "Chars like a sugar, but Benedict's stays blue.",
  },
  {
    id: "mgso4",
    name: "Magnesium sulfate",
    formula: "MgSO₄",
    results: {
      water: "Dissolves.",
      iodine: NONE,
      hcl: NO_FIZZ,
      benedicts: BEN_NEG,
      flame: "No characteristic color.",
      naoh: "White precipitate (Mg(OH)₂).",
      ph: "About 7 (neutral).",
      heat: "Gives off water vapor (it is a hydrate).",
    },
    key: "White precipitate with NaOH and no flame color.",
  },
  {
    id: "h3bo3",
    name: "Boric acid",
    formula: "H₃BO₃",
    results: {
      water: "Slightly soluble in cold water; more dissolves when warm. Pearly, slippery flakes.",
      iodine: NONE,
      hcl: NO_FIZZ,
      benedicts: BEN_NEG,
      flame: "Bright green.",
      naoh: NAOH_NONE,
      ph: "About 5 (weakly acidic).",
      heat: "Melts and puffs up into a glassy mass.",
    },
    key: "Green flame.",
  },
  {
    id: "nh4cl",
    name: "Ammonium chloride",
    formula: "NH₄Cl",
    results: {
      water: "Dissolves, and the water gets noticeably colder.",
      iodine: NONE,
      hcl: NO_FIZZ,
      benedicts: BEN_NEG,
      flame: "No characteristic color.",
      naoh: "Sharp ammonia smell when warmed.",
      ph: "About 5 (weakly acidic).",
      heat: "White fumes; it sublimes and re-forms on the cooler part of the tube.",
    },
    key: "Ammonia smell with NaOH; water turns cold.",
  },
];

/** Tests whose results differ between two powders (to explain a wrong guess). */
export function contradictions(guess: Powder, actual: Powder, ran: readonly PowderTest[]): PowderTest[] {
  return ran.filter((t) => guess.results[t] !== actual.results[t]);
}
