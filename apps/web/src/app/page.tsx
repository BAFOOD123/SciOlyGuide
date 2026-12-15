import Link from "next/link";
import { redirect } from "next/navigation";
import { allCatalogs } from "@sciolyguide/qbank/banks";
import { SPECIMENS } from "@sciolyguide/rocks-minerals";
import { getUser } from "@/lib/auth";
import { officialTests } from "@/lib/official-tests";

const ICONS = {
  book: "M12 6.04A8.97 8.97 0 0 0 6 3.75c-1.05 0-2.06.18-3 .51v14.25A8.99 8.99 0 0 1 6 18c2.3 0 4.4.87 6 2.29m0-14.25a8.97 8.97 0 0 1 6-2.29c1.05 0 2.06.18 3 .51v14.25A8.99 8.99 0 0 0 18 18a8.97 8.97 0 0 0-6 2.29m0-14.25v14.25",
  target: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-4.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9Zm0-3.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Z",
  key: "M15.75 5.25a3 3 0 0 1 3 3m3 0a6 6 0 0 1-7.03 5.91c-.57-.1-1.17.03-1.58.44L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.82c0-.6.24-1.17.66-1.59l6.5-6.5c.41-.41.53-1.01.44-1.58A6 6 0 1 1 21.75 8.25Z",
  gem: "M6 3h12l4 6-10 12L2 9l4-6Zm-4 6h20M12 21 8 9l4-6 4 6-4 12",
  trophy:
    "M16.5 18.75h-9m9 0a3 3 0 0 1 3 3h-15a3 3 0 0 1 3-3m9 0v-3.38c0-.62-.5-1.12-1.12-1.12h-.87m-6.51 4.5v-3.38c0-.62.5-1.12 1.12-1.12h.87m4.5 0a6.02 6.02 0 0 1-4.5 0m4.5 0a6 6 0 0 0 3.24-4.56M7.73 9.73a6 6 0 0 0 4.27 4.52m-4.27-4.52a6.38 6.38 0 0 1-.27-1.98V4.5h9.08v3.25c0 .69-.1 1.36-.27 1.98M7.73 9.73A3.75 3.75 0 0 1 4.5 6V4.5h3m9.04 5.23A3.75 3.75 0 0 0 19.5 6V4.5h-3",
  chart: "M3 13.13c0-.62.5-1.13 1.13-1.13h2.25c.62 0 1.12.5 1.12 1.13v6.75c0 .62-.5 1.12-1.12 1.12H4.13C3.5 21 3 20.5 3 19.88v-6.75Zm6.75-4.5c0-.62.5-1.13 1.13-1.13h2.25c.62 0 1.12.5 1.12 1.13v11.25c0 .62-.5 1.12-1.12 1.12h-2.25c-.63 0-1.13-.5-1.13-1.12V8.63Zm6.75-4.5c0-.62.5-1.13 1.13-1.13h2.25C20.5 3 21 3.5 21 4.13v15.75c0 .62-.5 1.12-1.12 1.12h-2.25c-.63 0-1.13-.5-1.13-1.12V4.13Z",
  users:
    "M18 18.72a9.09 9.09 0 0 0 3.74-.48 3 3 0 0 0-4.68-2.72M18 18.72v.03c0 .22-.01.45-.04.67A11.94 11.94 0 0 1 12 21c-2.17 0-4.2-.58-5.96-1.58a6.06 6.06 0 0 1-.04-.7m12 0a5.97 5.97 0 0 0-.94-3.2M6 18.72a9.09 9.09 0 0 1-3.74-.48 3 3 0 0 1 4.68-2.72M6 18.72a5.97 5.97 0 0 1 .94-3.2m0 0a6 6 0 0 1 10.12 0M15 6.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm6 3a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Zm-13.5 0a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Z",
  check: "m4.5 12.75 6 6 9-13.5",
} as const;

function Icon({ name, className = "size-5" }: { name: keyof typeof ICONS; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d={ICONS[name]} />
    </svg>
  );
}

export default async function Home() {
  if (await getUser()) redirect("/dashboard");
  const catalogs = allCatalogs();
  const questions = catalogs.reduce((n, c) => n + c.total, 0);
  const generators = catalogs.reduce((n, c) => n + c.generators, 0);
  const tests = officialTests().length;
  const round = (n: number) => (n >= 1000 ? `${Math.floor(n / 100) / 10}k+`.replace(".0k", "k") : String(n));

  const FEATURES: { icon: keyof typeof ICONS; title: string; body: string }[] = [
    {
      icon: "book",
      title: "A guide for all 23 events",
      body: "Every 2027 Division C event has a researched study guide. Written events add topic practice and timed tests; build events get the device rules, scoring and design strategy.",
    },
    {
      icon: "target",
      title: "Practice that mirrors the test",
      body: `${questions.toLocaleString()} checked questions plus ${generators} worked-problem generators that never run out. Every answer comes with an explanation, and your mistakes come back until you've got them.`,
    },
    {
      icon: "trophy",
      title: `${tests.toLocaleString()} real invitational tests`,
      body: "Full-length tests from MIT, Princeton, UT Austin, Golden Gate and dozens more, most with the official key, ranked by how well they fit the 2027 rules. Sit one on a timer and track your score.",
    },
    {
      icon: "key",
      title: "Codebusters, every cipher",
      body: "Fresh puzzles for all 11 Division C cipher types, including Homophonic, with a solving workspace — frequency table, trigraph decoder, column arranger — and tournament-style scoring.",
    },
    {
      icon: "gem",
      title: `Rocks and Minerals: ${SPECIMENS.length} specimens`,
      body: "Identify specimens from real photos and their properties, take timed station rotations and review with spaced-repetition flashcards.",
    },
    {
      icon: "chart",
      title: "Progress you can act on",
      body: "Daily goals, a streak, a heatmap and a focus list that points you at your weakest topics — not just a pile of numbers.",
    },
  ];

  return (
    <div className="space-y-24 pb-8">
      {/* Hero */}
      <section className="relative grid items-center gap-12 pt-4 lg:grid-cols-[1.05fr_1fr] lg:pt-10">
        <div aria-hidden className="pointer-events-none absolute -top-24 left-1/2 -z-10 h-[28rem] w-[56rem] -translate-x-1/2 rounded-full bg-gradient-to-tr from-brand-300/35 via-sky-200/25 to-fuchsia-200/30 blur-3xl dark:from-brand-700/25 dark:via-sky-900/15 dark:to-fuchsia-900/20" />
        <div className="space-y-7 text-center lg:text-left">
          <p className="chip mx-auto gap-1.5 border border-brand-200 bg-white/70 py-1 pl-1.5 pr-3 text-brand-800 backdrop-blur lg:mx-0 dark:border-brand-800 dark:bg-brand-950/50 dark:text-brand-200">
            <span className="rounded-full bg-brand-600 px-2 py-0.5 text-[11px] font-semibold text-white">New</span>
            Team stats for captains and coaches
          </p>
          <h1 className="text-4xl font-bold tracking-tight [text-wrap:balance] sm:text-5xl lg:text-6xl">
            Train for Science Olympiad like it&apos;s <span className="bg-gradient-to-r from-brand-600 to-fuchsia-600 bg-clip-text text-transparent dark:from-brand-400 dark:to-fuchsia-400">tournament day</span>.
          </h1>
          <p className="mx-auto max-w-xl text-lg text-zinc-600 [text-wrap:pretty] lg:mx-0 dark:text-zinc-400">
            Study guides, unlimited practice, real invitational tests and team tools for all 23 Division C events of the 2026–27 season. Free, and made by competitors.
          </p>
          <div className="flex flex-wrap justify-center gap-3 lg:justify-start">
            <Link href="/signup" className="btn btn-primary px-6 py-3 text-base">
              Create a free account
            </Link>
            <Link href="/events" className="btn btn-secondary px-6 py-3 text-base">
              Browse the events
            </Link>
          </div>
          <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm text-zinc-500 lg:justify-start">
            {["No ads", "No email needed", "Works on your phone"].map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <Icon name="check" className="size-4 text-emerald-600" />
                {t}
              </li>
            ))}
          </ul>
        </div>

        {/* Product preview */}
        <div className="relative mx-auto w-full max-w-md lg:max-w-none" aria-label="Preview of a practice question" role="img">
          <div className="card absolute -bottom-12 -left-10 z-10 hidden w-56 -rotate-3 p-4 shadow-xl xl:block">
            <p className="text-xs font-medium text-zinc-500">Team · this week</p>
            <ul className="mt-2 space-y-2 text-sm">
              {[
                ["Maya", 179, 77],
                ["Arjun", 130, 68],
                ["Sofia", 214, 56],
              ].map(([n, q, a]) => (
                <li key={n as string} className="flex items-center gap-2">
                  <span className="grid size-6 place-items-center rounded-full bg-brand-500 text-[11px] font-semibold text-white">{(n as string)[0]}</span>
                  <span className="flex-1">{n}</span>
                  <span className="tabular-nums text-zinc-500">{q}</span>
                  <span className={`w-9 text-right tabular-nums ${(a as number) >= 75 ? "text-emerald-600" : (a as number) >= 60 ? "text-amber-600" : "text-red-600"}`}>{a}%</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="card relative space-y-4 p-6 shadow-xl shadow-brand-900/5">
            <div className="flex items-center justify-between text-xs">
              <span className="chip bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-200">Astronomy · Distances</span>
              <span className="tabular-nums text-zinc-500">7 / 25</span>
            </div>
            <p className="font-medium leading-snug">Which property of a Cepheid variable makes it useful as a standard candle?</p>
            <ul className="space-y-2 text-sm">
              {[
                ["A", "Its color never changes", false],
                ["B", "Its pulsation period is tied to its luminosity", true],
                ["C", "It is always in an eclipsing binary", false],
                ["D", "Its spectrum has no hydrogen lines", false],
              ].map(([k, t, ok]) => (
                <li
                  key={k as string}
                  className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${ok ? "border-emerald-400 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-100" : "border-zinc-200 dark:border-zinc-800"}`}
                >
                  <span className={`grid size-6 place-items-center rounded-md text-xs font-bold ${ok ? "bg-emerald-500 text-white" : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"}`}>{ok ? "✓" : k}</span>
                  {t}
                </li>
              ))}
            </ul>
            <p className="rounded-xl bg-zinc-50 p-3 text-sm text-zinc-600 dark:bg-zinc-800/60 dark:text-zinc-300">
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">Why:</span> the period–luminosity relation (Leavitt&apos;s law). Measure the period, get the true
              luminosity, compare it with how bright the star looks — and you have the distance.
            </p>
          </div>
        </div>
      </section>

      {/* Numbers */}
      <section aria-label="What's inside" className="card grid grid-cols-2 divide-zinc-200 sm:grid-cols-4 sm:divide-x dark:divide-zinc-800">
        {[
          ["23", "Division C events"],
          [round(questions), "checked questions"],
          [round(tests), "real invitational tests"],
          ["11", "cipher types"],
        ].map(([n, l]) => (
          <div key={l} className="p-5 text-center">
            <p className="text-3xl font-bold tracking-tight tabular-nums">{n}</p>
            <p className="text-sm text-zinc-500">{l}</p>
          </div>
        ))}
      </section>

      {/* Features */}
      <section className="space-y-8">
        <div className="mx-auto max-w-2xl space-y-2 text-center">
          <h2 className="text-3xl font-bold tracking-tight">Everything for your events, in one place</h2>
          <p className="text-zinc-600 dark:text-zinc-400">Built around how each event is actually run and scored, checked against the 2027 rules.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div key={f.title} className="card card-hover space-y-3 p-6">
              <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-200 dark:bg-brand-950/60 dark:text-brand-300 dark:ring-brand-800">
                <Icon name={f.icon} />
              </span>
              <h3 className="font-semibold">{f.title}</h3>
              <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Teams */}
      <section className="grid items-center gap-10 lg:grid-cols-2">
        <div className="space-y-5">
          <span className="grid size-10 place-items-center rounded-xl bg-brand-600 text-white">
            <Icon name="users" />
          </span>
          <h2 className="text-3xl font-bold tracking-tight [text-wrap:balance]">Your whole team, on one page</h2>
          <p className="text-zinc-600 dark:text-zinc-400">Start a team, share the six-letter code, and captains and coaches get the view they usually build by hand in a spreadsheet.</p>
          <ul className="space-y-3">
            {[
              ["Every member's stats", "Questions and accuracy this week and all time, streaks, real-test scores and each person's weakest topics."],
              ["Event coverage", "Who's on which event, the team's accuracy in each one, events nobody has yet — and conflict-block clashes."],
              ["Assignments", "Everyone gets the same timed test, with due dates and results side by side. Export it all to CSV."],
            ].map(([t, b]) => (
              <li key={t} className="flex gap-3">
                <Icon name="check" className="mt-0.5 size-5 shrink-0 text-brand-600 dark:text-brand-400" />
                <span>
                  <span className="font-medium">{t}.</span> <span className="text-zinc-600 dark:text-zinc-400">{b}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div className="card overflow-hidden" aria-hidden>
          <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 text-sm dark:border-zinc-800">
            <span className="font-semibold">Lincoln HS · Stats</span>
            <span className="text-xs text-zinc-500">last 7 days</span>
          </div>
          <table className="w-full text-sm">
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {[
                ["Sofia", "Disease Detectives", 214, 53, [3, 5, 4, 6, 8, 5, 7, 9, 6, 8, 7, 9, 8, 9]],
                ["Maya", "Astronomy", 179, 76, [6, 7, 5, 6, 7, 8, 6, 7, 5, 6, 8, 7, 6, 8]],
                ["Priya", "Botany", 156, 67, [0, 0, 2, 3, 2, 5, 6, 7, 8, 6, 7, 5, 6, 3]],
                ["Arjun", "Circuit Lab", 130, 68, [5, 0, 3, 4, 3, 6, 5, 8, 6, 7, 7, 6, 8, 7]],
              ].map(([n, e, q, a, days]) => (
                <tr key={n as string}>
                  <td className="py-2.5 pl-4">
                    <span className="block font-medium">{n}</span>
                    <span className="block text-xs text-zinc-500">{e}</span>
                  </td>
                  <td className="px-2 tabular-nums">{q}</td>
                  <td className={`px-2 tabular-nums ${(a as number) >= 75 ? "text-emerald-600" : (a as number) >= 60 ? "text-amber-600" : "text-red-600"}`}>{a}%</td>
                  <td className="pr-4">
                    <span className="flex h-6 items-end justify-end gap-0.5">
                      {(days as number[]).map((d, i) => (
                        <span key={i} className={`w-1.5 rounded-sm ${d ? "bg-brand-500" : "bg-zinc-200 dark:bg-zinc-700"}`} style={{ height: `${Math.max(8, (d / 9) * 100)}%` }} />
                      ))}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* How it works */}
      <section className="space-y-8">
        <h2 className="text-center text-3xl font-bold tracking-tight">Up and running in five minutes</h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {[
            ["Pick your events", "Choose what you compete in. You'll see conflict-block clashes right away."],
            ["Learn, then drill", "Read the guide, practice by topic, then take a timed test or a real invitational."],
            ["Bring your team", "Share a code. Your coach sees everyone's progress and assigns practice tests."],
          ].map(([t, b], i) => (
            <li key={t} className="card relative p-6">
              <span className="absolute right-5 top-4 text-5xl font-bold text-zinc-100 tabular-nums dark:text-zinc-800">{i + 1}</span>
              <h3 className="relative font-semibold">{t}</h3>
              <p className="relative mt-1.5 text-sm text-zinc-600 dark:text-zinc-400">{b}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 via-brand-700 to-fuchsia-700 px-6 py-14 text-center text-white shadow-xl shadow-brand-900/20">
        <div aria-hidden className="pointer-events-none absolute -left-10 -top-10 size-64 rounded-full bg-white/10 blur-2xl" />
        <div aria-hidden className="pointer-events-none absolute -bottom-16 -right-10 size-72 rounded-full bg-fuchsia-400/20 blur-3xl" />
        <h2 className="relative text-3xl font-bold tracking-tight [text-wrap:balance]">Start with your events tonight</h2>
        <p className="relative mx-auto mt-3 max-w-xl text-brand-100">Free for every student and coach. No ads, no email, nothing to install.</p>
        <div className="relative mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/signup" className="btn bg-white px-6 py-3 text-base text-brand-700 shadow-sm hover:bg-brand-50">
            Create a free account
          </Link>
          <Link href="/signin" className="btn border border-white/40 px-6 py-3 text-base text-white hover:bg-white/10">
            Sign in
          </Link>
        </div>
      </section>
    </div>
  );
}
