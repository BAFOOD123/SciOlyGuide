/** Every event's question bank, plus lookups by event and question id. */
import type { Bank, Question } from "../types.ts";
import { catalogOf, type Catalog } from "../catalog.ts";
import { materialize, parseGeneratedId } from "../quiz.ts";
import anatomy from "./anatomy-physiology.ts";
import circuitLab from "./circuit-lab.ts";
import thermo from "./thermodynamics.ts";
import chemLab from "./chemistry-lab.ts";
import astronomy from "./astronomy.ts";
import botany from "./botany.ts";
import designerGenes from "./designer-genes.ts";
import diseaseDetectives from "./disease-detectives.ts";
import dynamicPlanet from "./dynamic-planet.ts";
import forensics from "./forensics.ts";
import remoteSensing from "./remote-sensing.ts";
import proteinModeling from "./protein-modeling.ts";
import experimentalDesign from "./experimental-design.ts";
import boomilever from "./boomilever.ts";
import electricVehicle from "./electric-vehicle.ts";
import hovercraft from "./hovercraft.ts";
import wrightStuff from "./wright-stuff.ts";
import waterQuality from "./water-quality.ts";
import pingPongParachute from "./ping-pong-parachute.ts";
import missionPossible from "./mission-possible.ts";
import engineeringCad from "./engineering-cad.ts";

export const BANKS: readonly Bank[] = [anatomy, circuitLab, thermo, chemLab, astronomy, botany, designerGenes, diseaseDetectives, dynamicPlanet, forensics, remoteSensing, proteinModeling, experimentalDesign, boomilever, electricVehicle, hovercraft, wrightStuff, waterQuality, pingPongParachute, missionPossible, engineeringCad];

const BY_EVENT = new Map(BANKS.map((b) => [b.event, b]));
const BY_ID = new Map<string, Question>();
for (const b of BANKS) for (const q of b.questions) BY_ID.set(q.id, q);

export function bankFor(event: string): Bank | undefined {
  return BY_EVENT.get(event);
}

export function hasBank(event: string): boolean {
  return BY_EVENT.has(event);
}

/** Authored questions by id; generated ids are regenerated from their seed. */
export function questionById(id: string): Question | undefined {
  const q = BY_ID.get(id);
  if (q) return q;
  const g = parseGeneratedId(id);
  if (!g) return undefined;
  const bank = BY_EVENT.get(g.event);
  const gen = bank?.generators.find((x) => x.id === g.gen);
  return bank && gen ? materialize(bank, gen, g.seed) : undefined;
}

export function catalogFor(event: string): Catalog | undefined {
  const b = BY_EVENT.get(event);
  return b ? catalogOf(b) : undefined;
}

export function allCatalogs(): Catalog[] {
  return BANKS.map(catalogOf);
}

export function topicLabelOf(event: string, topic: string): string {
  return BY_EVENT.get(event)?.topics.find((t) => t.slug === topic)?.label ?? topic;
}
