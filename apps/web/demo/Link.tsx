/** Demo stand-in for next/link: maps app routes to the demo's hash views. */
import type { AnchorHTMLAttributes } from "react";

export function toView(href: string): string {
  const [pathQ = ""] = href.split("#");
  const [path = "", qs = ""] = pathQ.split("?");
  const withQs = (v: string) => (qs ? `${v}?${qs}` : v);

  if (path === "/" || path === "/dashboard") return "home";
  if (path === "/events") return "events";
  if (path === "/practice") return withQs("practice");
  if (path === "/review") return "review";
  if (path === "/bookmarks") return "bookmarks";
  // Official invitational tests ("tests" is taken by the Codebusters test list).
  if (path === "/tests") return withQs("official");
  if (path.startsWith("/tests/")) return `official-${path.slice(7)}`;

  // Event hubs and their sub-pages (practice, mistakes, guide, tools) all live
  // under the `event-<slug>/...` namespace, with the query string preserved.
  if (path.startsWith("/events/")) return withQs(`event-${path.slice(8)}`);

  // Anatomy label drills keep their own standalone tool route.
  if (path.startsWith("/anatomy-physiology")) {
    const rest = path.slice("/anatomy-physiology".length).split("/").filter(Boolean);
    if (rest[0] === "label" && rest[1]) return `anatomy-label-${rest[1]}`;
    return "event-anatomy-physiology";
  }

  if (path.startsWith("/rocks-and-minerals")) {
    const [, section, arg] = path.slice("/rocks-and-minerals".length).split("/");
    if (!section) return "rocks";
    if (section === "quiz" && arg) return `rocks-quiz-${arg}`;
    if (section === "photo-id") return `rocks-photo-${new URLSearchParams(qs).get("deck") ?? "all"}`;
    if (section === "flashcards") {
      const p = new URLSearchParams(qs);
      return `rocks-cards-${p.get("deck") ?? "all"}-${p.get("front") ?? "clues"}`;
    }
    return `rocks-${section}`;
  }

  const cb = path.replace(/^\/codebusters/, "");
  if (cb === "" || cb === "/") return "codebusters";
  if (cb === "/test") return "tests";
  const [, section, arg] = cb.split("/");
  if (section === "test" && arg) return `test-${arg}`;
  return arg ? `${section}-${arg}` : (section ?? "codebusters");
}

export default function Link({ href, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) {
  return <a href={`#${toView(href)}`} {...rest} />;
}
