/**
 * Maps an event tool id ("<slug>:<id>") to its rendered component. Calculators
 * and trial logs are data-driven from specs.ts; keep the ids here in sync with
 * TOOL_META in src/lib/event-tools.ts.
 */
import type { ReactNode } from "react";
import { CALCS, LOGS } from "./specs.ts";
import { Calculator } from "./Calculator.tsx";
import { TrialLog } from "./TrialLog.tsx";

export function renderTool(slug: string, id: string): ReactNode {
  const key = `${slug}:${id}`;
  const calc = CALCS[key];
  if (calc) return <Calculator spec={calc} />;
  const log = LOGS[key];
  if (log) return <TrialLog spec={log} />;
  return null;
}

export function hasTool(slug: string, id: string): boolean {
  const key = `${slug}:${id}`;
  return key in CALCS || key in LOGS;
}
