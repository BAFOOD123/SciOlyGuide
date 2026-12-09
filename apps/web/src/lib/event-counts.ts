import { catalogFor } from "@sciolyguide/qbank/banks";
import { DIV_C_EVENTS } from "./events";
import { toolsFor } from "./event-tools";
import { officialTestCounts } from "./official-tests";
import type { EventCounts } from "@/components/events/EventsIndex";

/** Question, generator, tool and official-test counts per event (Codebusters and Rocks and Minerals have their own engines). */
export function eventCounts(): Record<string, EventCounts> {
  const out: Record<string, EventCounts> = {};
  const tests = officialTestCounts();
  for (const e of DIV_C_EVENTS) {
    const c = catalogFor(e.slug);
    out[e.slug] = { questions: c?.total ?? 0, generators: c?.generators ?? 0, tools: toolsFor(e.slug).length, tests: tests[e.slug] ?? 0 };
  }
  out.codebusters = { questions: 0, generators: 11, tools: 3, tests: tests.codebusters ?? 0 };
  out["rocks-and-minerals"] = { questions: 0, generators: 21, tools: 5, tests: tests["rocks-and-minerals"] ?? 0 };
  return out;
}
