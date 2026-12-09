/** Everything the ⌘K palette can jump to. Pure data, safe for client bundles. */
import { CIPHERS } from "@sciolyguide/codebusters";
import { BUILD_BLOCK, DIV_C_EVENTS } from "./events";
import { toolsFor } from "./event-tools";

export interface SearchItem {
  label: string;
  /** Second line / group context. */
  hint: string;
  href: string;
  group: "Pages" | "Events" | "Practice" | "Tools";
  /** Extra words that should match. */
  keywords?: string;
}

const PAGES: SearchItem[] = [
  { label: "Dashboard", hint: "Daily goal, streak and your events", href: "/dashboard", group: "Pages", keywords: "home progress" },
  { label: "Practice builder", hint: "Mix events and topics into one test", href: "/practice", group: "Pages", keywords: "quiz test generate" },
  { label: "All events", hint: "All 23 Division C events", href: "/events", group: "Pages", keywords: "list catalog" },
  { label: "Official tests", hint: "Real invitational tests with keys, on a timer", href: "/tests", group: "Pages", keywords: "invitational tournament exam past papers test exchange full length" },
  { label: "Bookmarks", hint: "Questions you saved", href: "/bookmarks", group: "Pages", keywords: "saved starred" },
  { label: "Mistakes", hint: "Questions to re-learn", href: "/review", group: "Pages", keywords: "wrong review missed" },
  { label: "Teams", hint: "Join codes, assignments and leaderboard", href: "/teams", group: "Pages", keywords: "coach club roster" },
  { label: "Settings", hint: "Theme, daily goal and default level", href: "/settings", group: "Pages", keywords: "dark mode account preferences" },
];

let cached: SearchItem[] | null = null;

export function searchItems(): SearchItem[] {
  if (cached) return cached;
  const out: SearchItem[] = [...PAGES];
  for (const e of DIV_C_EVENTS) {
    out.push({ label: e.name, hint: `${e.category}${e.build ? " · Build" : ""}`, href: e.href, group: "Events", keywords: e.slug.replace(/-/g, " ") });
    out.push({ label: `${e.name} study guide`, hint: "Rules summary, topics and how to study", href: `/events/${e.slug}/guide`, group: "Events", keywords: "guide notes" });
    if (e.slug !== "codebusters" && e.slug !== "rocks-and-minerals" && e.block !== BUILD_BLOCK) {
      out.push({ label: `${e.name} practice`, hint: "Questions with explanations", href: `/events/${e.slug}/practice`, group: "Practice", keywords: "quiz questions" });
      out.push({ label: `${e.name} timed test`, hint: "Tournament conditions", href: `/events/${e.slug}/practice?mode=test`, group: "Practice", keywords: "exam timed" });
    }
    if (e.block !== BUILD_BLOCK) {
      out.push({ label: `${e.name} official tests`, hint: "Real invitational tests and keys", href: `/tests?event=${e.slug}`, group: "Practice", keywords: "invitational past exam tournament" });
    }
    for (const t of toolsFor(e.slug)) {
      out.push({ label: t.title, hint: e.name, href: t.href, group: "Tools", keywords: t.description });
    }
  }
  for (const c of CIPHERS) {
    out.push({ label: `${c.name} practice`, hint: `Codebusters · ${c.family}`, href: `/codebusters/practice/${c.type}`, group: "Practice", keywords: "cipher codebusters" });
    out.push({ label: `How to solve ${c.name}`, hint: "Codebusters lesson", href: `/codebusters/learn/${c.type}`, group: "Tools", keywords: "cipher learn" });
  }
  out.push(
    { label: "Codebusters timed test", hint: "Full mixed-cipher test", href: "/codebusters/test", group: "Practice", keywords: "cipher" },
    { label: "Specimen gallery", hint: "Rocks and Minerals · all 129 specimens", href: "/rocks-and-minerals/specimens", group: "Tools", keywords: "rocks minerals photos" },
    { label: "Photo ID drill", hint: "Rocks and Minerals", href: "/rocks-and-minerals/photo-id", group: "Practice", keywords: "rocks minerals identify" },
    { label: "Flashcards", hint: "Rocks and Minerals", href: "/rocks-and-minerals/flashcards", group: "Practice", keywords: "rocks minerals cards" },
    { label: "Reference tables", hint: "Rocks and Minerals · Mohs, luster, streak", href: "/rocks-and-minerals/reference", group: "Tools", keywords: "hardness" },
  );
  cached = out;
  return out;
}

/** Rank items for a query: prefix of a word beats substring; all words must match. */
export function rankItems(items: SearchItem[], query: string, limit = 12): SearchItem[] {
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!words.length) return items.filter((i) => i.group === "Pages").concat(items.filter((i) => i.group === "Events" && !i.label.endsWith("guide"))).slice(0, limit);
  const scored: { item: SearchItem; score: number }[] = [];
  for (const item of items) {
    const label = item.label.toLowerCase();
    const hay = `${label} ${item.hint.toLowerCase()} ${item.keywords?.toLowerCase() ?? ""}`;
    let score = 0;
    let ok = true;
    for (const w of words) {
      if (label.startsWith(w)) score += 6;
      else if (new RegExp(`\\b${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(label)) score += 4;
      else if (label.includes(w)) score += 2;
      else if (hay.includes(w)) score += 1;
      else {
        ok = false;
        break;
      }
    }
    if (!ok) continue;
    if (item.group === "Events") score += 0.5;
    score -= label.length / 200;
    scored.push({ item, score });
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, limit).map((s) => s.item);
}
