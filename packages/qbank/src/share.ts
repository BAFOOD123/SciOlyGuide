/**
 * Share codes: a quiz is fully determined by its config + seed, so a short code
 * lets teammates take exactly the same test with no server involved.
 */
import type { Format, Level, QuizConfig } from "./types.ts";

export interface SharedTest extends QuizConfig {
  /** Minutes (0 = untimed). */
  minutes: number;
  title?: string;
}

interface Packed {
  v: 1;
  e: string[];
  t: string[];
  n: number;
  l: Level;
  f: Format;
  s: number;
  m: number;
  g?: 0;
  ti?: string;
}

function b64url(s: string): string {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function unb64url(s: string): string {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

export function encodeShare(t: SharedTest): string {
  const p: Packed = { v: 1, e: t.events, t: t.topics, n: t.count, l: t.level, f: t.format, s: t.seed >>> 0, m: t.minutes };
  if (t.generated === false) p.g = 0;
  if (t.title) p.ti = t.title.slice(0, 80);
  return b64url(JSON.stringify(p));
}

export function decodeShare(code: string): SharedTest | null {
  try {
    const p = JSON.parse(unb64url(code.trim())) as Packed;
    if (p.v !== 1 || !Array.isArray(p.e) || !p.e.length) return null;
    const level = ([1, 2, 3] as const).includes(p.l) ? p.l : 3;
    const format = (["mc", "fr", "mixed"] as const).includes(p.f) ? p.f : "mc";
    return {
      events: p.e.map(String).slice(0, 24),
      topics: Array.isArray(p.t) ? p.t.map(String).slice(0, 400) : [],
      count: Math.max(1, Math.min(200, Number(p.n) || 20)),
      level,
      format,
      seed: Number(p.s) >>> 0 || 1,
      minutes: Math.max(0, Math.min(180, Number(p.m) || 0)),
      generated: p.g === 0 ? false : undefined,
      title: typeof p.ti === "string" ? p.ti.slice(0, 80) : undefined,
    };
  } catch {
    return null;
  }
}
