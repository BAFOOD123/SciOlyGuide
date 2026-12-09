import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/auth";

const FEATURES = [
  {
    title: "All 23 Division C events",
    body: "Every 2027 event has a researched study guide: written events add topic practice and timed tests, and build events get the device rules, scoring and design strategy. Pick your events — with conflict-block warnings — and your home page tracks each one.",
  },
  {
    title: "Practice that mirrors the test",
    body: "Thousands of checked questions plus worked-problem generators that never run out. Every question shows the answer and an explanation. Take timed tests under tournament conditions with a shareable code, and a mistakes list that clears as you master it.",
  },
  {
    title: "Codebusters: every 2027 cipher",
    body: "Unlimited fresh puzzles for all 11 Division C cipher types, including Homophonic. The workspace fills repeated letters and gives you a frequency table, trigraph decoder and column arranger — or switch to paper mode. Scored two free errors, then −100 each.",
  },
  {
    title: "Rocks and Minerals: 129 specimens",
    body: "Identify specimens from real photos and their properties, take timed station-rotation tests, review with spaced-repetition flashcards, and browse a full property sheet for every rock and mineral on the official 2027 list.",
  },
  {
    title: "1,600+ real invitational tests",
    body: "Full-length tests from MIT, Princeton, UT Austin, Golden Gate and dozens more invitationals, most with the official key, sorted by how well they fit the 2027 rules. Sit one on a timer with the packet on screen, then score it and track your results.",
  },
  {
    title: "Your events, your progress",
    body: "Daily goals, bookmarks, a streak heatmap and a focus list that points you at your weakest topics. Coaches can set team assignments. Everything saves to your account, and it's completely free.",
  },
];

export default async function Home() {
  if (await getUser()) redirect("/dashboard");
  return (
    <div className="space-y-16 py-6">
      <section className="mx-auto max-w-3xl space-y-6 text-center">
        <p className="chip mx-auto bg-brand-100 text-brand-800 dark:bg-brand-900/60 dark:text-brand-200">Free · Division C · 2026–27 season</p>
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          The Science Olympiad study guide that <span className="text-brand-600">trains you for the event</span>.
        </h1>
        <p className="text-lg text-zinc-600 dark:text-zinc-400">
          All 23 Division C events, each with a researched study guide, unlimited practice, timed tests and tools built around how the event is
          actually scored. Free, and made by competitors.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/signup" className="btn btn-primary px-6 py-3 text-base">
            Create a free account
          </Link>
          <Link href="/events" className="btn btn-secondary px-6 py-3 text-base">
            Browse the events
          </Link>
        </div>
      </section>

      <section aria-label="Sample" className="card mx-auto max-w-3xl p-6">
        <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-zinc-500">Aristocrat</p>
        <div className="flex flex-wrap gap-x-5 gap-y-4 font-mono">
          {[
            ["CVP", "THE"],
            ["QRRZ", "GOOD"],
            ["CVLMQ", "THING"],
          ].map(([c, p]) => (
            <div key={c} className="flex gap-1">
              {[...c!].map((ch, i) => (
                <div key={i} className="flex w-8 flex-col items-center gap-1">
                  <span className="text-sm text-zinc-500">{ch}</span>
                  <span className="grid h-8 w-full place-items-center rounded-md border border-brand-300 font-semibold text-brand-700 dark:border-brand-700 dark:text-brand-300">
                    {p![i]}
                  </span>
                </div>
              ))}
            </div>
          ))}
          <span className="self-end pb-1 text-zinc-400">…</span>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        {FEATURES.map((f) => (
          <div key={f.title} className="card space-y-2 p-6">
            <h2 className="font-semibold">{f.title}</h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">{f.body}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-2xl space-y-4 text-center">
        <h2 className="text-2xl font-bold tracking-tight">Start with your events tonight</h2>
        <p className="text-zinc-600 dark:text-zinc-400">
          Pick the events you compete in and get a study plan, practice and tools for each one. No cost, no ads.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/signup" className="btn btn-primary px-6 py-3 text-base">
            Create a free account
          </Link>
        </div>
        <p className="pt-2 text-xs text-zinc-500">
          A free, student-made study tool. Not affiliated with or endorsed by Science Olympiad, Inc. Official rules are at soinc.org.
        </p>
      </section>
    </div>
  );
}
