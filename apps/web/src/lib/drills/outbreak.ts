/**
 * Disease Detectives: food-specific attack-rate tables, the way an outbreak
 * investigation finds the vehicle. Every table is internally consistent (each
 * food splits the same guests, so every row has the same total ill and well),
 * and exactly one food stands out.
 */
import { mulberry32, type Rng } from "@sciolyguide/qbank";

export interface FoodRow {
  food: string;
  /** a: ate and ill, b: ate and well, c: didn't eat and ill, d: didn't eat and well. */
  a: number;
  b: number;
  c: number;
  d: number;
}

export interface Outbreak {
  seed: number;
  setting: string;
  guests: number;
  ill: number;
  rows: FoodRow[];
  culprit: string;
}

const SETTINGS: { name: string; foods: string[] }[] = [
  { name: "a church potluck", foods: ["Potato salad", "Fried chicken", "Green beans", "Deviled eggs", "Coleslaw", "Lemonade", "Chocolate cake", "Rolls"] },
  { name: "a wedding reception", foods: ["Shrimp cocktail", "Roast beef", "Caesar salad", "Mashed potatoes", "Wedding cake", "Fruit punch", "Stuffed mushrooms", "Rice pilaf"] },
  { name: "a school cafeteria lunch", foods: ["Turkey sandwich", "Chicken nuggets", "Fruit cup", "Milk", "Corn", "Tater tots", "Garden salad", "Pudding"] },
  { name: "a company picnic", foods: ["Hamburgers", "Hot dogs", "Macaroni salad", "Watermelon", "Baked beans", "Iced tea", "Brownies", "Corn on the cob"] },
  { name: "a team banquet", foods: ["Chicken alfredo", "Garlic bread", "Tossed salad", "Meatballs", "Cheesecake", "Sweet tea", "Steamed broccoli", "Tiramisu"] },
];

export const attackRate = (ill: number, well: number) => (ill + well ? ill / (ill + well) : 0);
export const relativeRisk = (r: FoodRow) => attackRate(r.a, r.b) / attackRate(r.c, r.d);
export const oddsRatio = (r: FoodRow) => (r.a * r.d) / (r.b * r.c);

const int = (rand: Rng, lo: number, hi: number) => lo + Math.floor(rand() * (hi - lo + 1));

function shuffle<T>(rand: Rng, xs: T[]): T[] {
  const out = xs.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export function makeOutbreak(seed: number): Outbreak {
  const rand = mulberry32(seed);
  for (;;) {
    const setting = SETTINGS[int(rand, 0, SETTINGS.length - 1)]!;
    const foods = shuffle(rand, setting.foods).slice(0, int(rand, 5, 6));
    const culprit = foods[int(rand, 0, foods.length - 1)]!;
    const N = int(rand, 50, 140);
    // The vehicle: most guests ate it; most who ate it got sick.
    const ateC = Math.round(N * (0.45 + rand() * 0.35));
    const aC = Math.round(ateC * (0.55 + rand() * 0.3));
    const cC = Math.max(1, Math.round((N - ateC) * (0.03 + rand() * 0.12)));
    const I = aC + cC;
    const rows: FoodRow[] = foods.map((food) => {
      if (food === culprit) return { food, a: aC, b: ateC - aC, c: cC, d: N - ateC - cC };
      const ate = Math.round(N * (0.3 + rand() * 0.55));
      const expect = (I * ate) / N;
      let a = Math.round(expect * (0.8 + rand() * 0.4));
      a = Math.min(Math.max(a, Math.max(0, I - (N - ate))), Math.min(I, ate));
      return { food, a, b: ate - a, c: I - a, d: N - ate - (I - a) };
    });
    const ok = rows.every((r) => r.a >= 1 && r.b >= 1 && r.c >= 1 && r.d >= 1);
    if (!ok) continue;
    const rr = new Map(rows.map((r) => [r.food, relativeRisk(r)]));
    const top = rr.get(culprit)!;
    if (top < 3 || rows.some((r) => r.food !== culprit && rr.get(r.food)! > Math.min(1.6, top / 2.5))) continue;
    return { seed, setting: setting.name, guests: N, ill: I, rows, culprit };
  }
}

/** Percent with one decimal (how answers are shown). */
export const pct1 = (x: number) => Math.round(x * 1000) / 10;
export const r2 = (x: number) => Math.round(x * 100) / 100;

/** Accept an answer within a rounding tolerance. */
export function close(input: string, target: number, tol: number): boolean {
  const v = Number(input.replace(/[%,\s]/g, ""));
  return Number.isFinite(v) && Math.abs(v - target) <= tol;
}
