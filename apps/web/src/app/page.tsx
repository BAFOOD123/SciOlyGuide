import Link from "next/link";
import { redirect } from "next/navigation";
import { allCatalogs } from "@sciolyguide/qbank/banks";
import { SPECIMENS, photosFor, specimenById } from "@sciolyguide/rocks-minerals";
import { getUser } from "@/lib/auth";
import { officialTests, readableHere } from "@/lib/official-tests";

/**
 * The signed-out front page, laid out like an Apple product page: one clear
 * headline, real numbers, and real screens of the app instead of icon grids.
 */
export default async function Home() {
  if (await getUser()) redirect("/dashboard");
  const catalogs = allCatalogs();
  const questions = catalogs.reduce((n, c) => n + c.total, 0);
  const generators = catalogs.reduce((n, c) => n + c.generators, 0);
  const tests = officialTests().filter(readableHere).length;
  const specimens = ["pyrite", "malachite", "fluorite", "azurite", "obsidian", "quartz", "galena", "calcite"]
    .map((id) => ({ s: specimenById(id), p: photosFor(id)[0] }))
    .filter((x): x is { s: NonNullable<typeof x.s>; p: NonNullable<typeof x.p> } => !!x.s && !!x.p)
    .slice(0, 3);

  return (
    <div className="-mt-8 pb-8">
      {/* Hero */}
      <section className="mx-auto max-w-4xl pt-16 pb-12 text-center sm:pt-24">
        <p className="text-[15px] font-medium text-zinc-500">Science Olympiad · Division C · 2026–27</p>
        <h1 className="mt-3 text-[44px] leading-[1.05] font-semibold tracking-[-0.03em] [text-wrap:balance] sm:text-7xl">
          Every event. Every test. <span className="text-zinc-400 dark:text-zinc-500">One&nbsp;app.</span>
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-zinc-600 [text-wrap:pretty] sm:text-xl dark:text-zinc-400">
          Study guides and practice for all 23 events, {tests.toLocaleString()} real invitational tests you can sit right here, and a team page your coach will actually use. Free.
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
          <Link href="/signup" className="btn btn-primary px-6 py-3 text-[17px]">
            Get started
          </Link>
          <Link href="/events" className="btn-link text-[17px]">
            Look around first ›
          </Link>
        </div>
      </section>

      {/* The practice screen, as it looks in the app */}
      <section aria-label="A practice question" className="mx-auto max-w-3xl">
        <div className="rounded-[28px] border border-black/[0.06] bg-white p-3 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.25)] dark:border-white/[0.08] dark:bg-zinc-900">
          <div className="rounded-[20px] bg-zinc-50 p-6 sm:p-8 dark:bg-black/40">
            <div className="flex items-center justify-between text-[13px] text-zinc-500">
              <span>Astronomy · Distance ladder</span>
              <span className="tabular-nums">7 of 25</span>
            </div>
            <p className="mt-4 text-xl leading-snug font-semibold tracking-[-0.01em] [text-wrap:pretty] sm:text-2xl">Which property of a Cepheid variable makes it a standard candle?</p>
            <ul className="mt-5 space-y-2 text-[15px]">
              {[
                ["A", "Its colour never changes", false],
                ["B", "Its pulsation period is tied to its luminosity", true],
                ["C", "It is always in an eclipsing binary", false],
                ["D", "Its spectrum has no hydrogen lines", false],
              ].map(([k, t, ok]) => (
                <li
                  key={k as string}
                  className={`flex items-center gap-3 rounded-xl px-4 py-3 ${ok ? "bg-emerald-50 text-emerald-900 ring-1 ring-emerald-500/40 dark:bg-emerald-950/50 dark:text-emerald-100" : "bg-white ring-1 ring-black/[0.06] dark:bg-zinc-900 dark:ring-white/[0.08]"}`}
                >
                  <span className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold ${ok ? "bg-emerald-600 text-white" : "bg-black/[0.05] text-zinc-600 dark:bg-white/10 dark:text-zinc-300"}`}>{ok ? "✓" : k}</span>
                  {t}
                </li>
              ))}
            </ul>
            <p className="mt-5 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">
              <span className="font-semibold text-zinc-900 dark:text-zinc-100">Why.</span> Leavitt&apos;s law: a Cepheid&apos;s period gives its true luminosity. Compare that with how
              bright it looks and you have the distance.
            </p>
          </div>
        </div>
      </section>

      {/* Numbers */}
      <section aria-label="What's inside" className="mx-auto mt-20 grid max-w-4xl grid-cols-2 gap-y-8 text-center sm:grid-cols-4">
        {[
          ["23", "events, each with a guide"],
          [questions.toLocaleString(), "checked practice questions"],
          [tests.toLocaleString(), "real tests, readable here"],
          [String(generators), "problem generators"],
        ].map(([n, l]) => (
          <div key={l} className="px-3">
            <p className="text-4xl font-semibold tracking-[-0.03em] tabular-nums sm:text-5xl">{n}</p>
            <p className="mt-1 text-sm text-zinc-500">{l}</p>
          </div>
        ))}
      </section>

      {/* Real tests */}
      <Tile
        eyebrow="Official tests"
        title="Sit a real invitational, right in the app."
        body={`MIT, Princeton, Columbia, UT Austin and dozens more: ${tests.toLocaleString()} full-length tests, most with the official key. The packet opens in the app's own reader next to a countdown, the key stays hidden until time is up, and your score goes on your record.`}
        href="/tests"
        cta="See the test library"
      >
        <div className="grid grid-cols-[1fr_auto] gap-3 rounded-[20px] bg-zinc-100 p-3 dark:bg-black/40" aria-hidden>
          <div className="rounded-md bg-white p-5 shadow-[0_1px_3px_rgba(0,0,0,0.12)] dark:bg-zinc-200">
            <p className="text-center font-serif text-[13px] text-zinc-900">Anatomy &amp; Physiology · Invitational</p>
            <div className="mt-4 space-y-2">
              {[92, 80, 88, 64, 0, 90, 76, 84, 58, 0, 86, 70].map((w, i) => (w ? <span key={i} className="block h-1.5 rounded-full bg-zinc-300" style={{ width: `${w}%` }} /> : <span key={i} className="block h-2" />))}
            </div>
          </div>
          <div className="w-28 space-y-1.5 rounded-md bg-white p-2.5 dark:bg-zinc-900">
            <p className="font-mono text-[15px] font-semibold tabular-nums">38:12</p>
            {["B", "D", "A", "", "C"].map((a, i) => (
              <div key={i} className="flex items-center gap-1">
                <span className="w-3 text-[10px] text-zinc-500 tabular-nums">{i + 1}</span>
                {["A", "B", "C", "D"].map((o) => (
                  <span key={o} className={`size-4 rounded-full text-[8px] leading-4 text-center ${o === a ? "bg-brand-600 text-white" : "ring-1 ring-black/15 dark:ring-white/20"}`}>
                    {o === a ? o : ""}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </Tile>

      {/* Two smaller tiles */}
      <section className="mx-auto mt-6 grid max-w-5xl gap-6 md:grid-cols-2">
        <div className="flex flex-col rounded-[28px] bg-white p-8 dark:bg-zinc-900">
          <p className="eyebrow">Codebusters</p>
          <h2 className="mt-2 text-2xl font-semibold [text-wrap:balance]">All 11 cipher types, with a real workspace.</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">
            Fresh puzzles every time, a frequency table and decoders beside the grid, and tournament-style scoring.
          </p>
          <div className="mt-6 rounded-2xl bg-zinc-50 p-4 font-mono text-[15px] leading-7 tracking-[0.18em] dark:bg-black/40" aria-hidden>
            <p className="text-zinc-400">XJQ KQWX XRPQ</p>
            <p className="font-semibold text-brand-700 dark:text-brand-400">THE BEST TIME</p>
          </div>
          <Link href="/codebusters" className="btn-link mt-6 text-[15px]">
            Try a cipher ›
          </Link>
        </div>
        <div className="flex flex-col rounded-[28px] bg-white p-8 dark:bg-zinc-900">
          <p className="eyebrow">Rocks and Minerals</p>
          <h2 className="mt-2 text-2xl font-semibold [text-wrap:balance]">{SPECIMENS.length} specimens to know by sight.</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">
            Identify from real photographs, run timed station rotations and review with flashcards that space themselves out.
          </p>
          <div className="mt-6 grid grid-cols-3 gap-2">
            {specimens.map(({ s, p }) => (
              <figure key={s.id} className="overflow-hidden rounded-xl bg-zinc-100 dark:bg-zinc-800">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/specimens/${p.key}.jpg`} alt={s.name} width={p.width} height={p.height} className="aspect-square w-full object-cover" loading="lazy" />
                <figcaption className="px-2 py-1.5 text-center text-xs text-zinc-600 dark:text-zinc-400">{s.name}</figcaption>
              </figure>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-zinc-400">Photos: {specimens.map(({ p }) => `${p.author} (${p.license})`).join(", ")}, via Wikimedia Commons.</p>
          <Link href="/rocks-and-minerals" className="btn-link mt-4 text-[15px]">
            Identify a specimen ›
          </Link>
        </div>
      </section>

      {/* Teams */}
      <Tile
        eyebrow="Teams"
        title="Your whole team, on one page."
        body="Start a team and share a six-letter code. Captains and coaches see every member's questions, accuracy, streak, real-test scores and weakest topics, which events are covered, and where two events clash in the same block. Export it all to a spreadsheet."
        href="/signup"
        cta="Start a team"
        flip
      >
        <div className="overflow-hidden rounded-[20px] bg-zinc-50 dark:bg-black/40" aria-hidden>
          <div className="flex items-center justify-between px-5 pt-4 pb-2 text-[13px]">
            <span className="font-semibold">Lincoln High · last 7 days</span>
            <span className="text-zinc-500">4 members</span>
          </div>
          <table className="w-full text-[13px]">
            <tbody>
              {[
                ["Sofia", "Disease Detectives", 214, 53],
                ["Maya", "Astronomy", 179, 76],
                ["Priya", "Botany", 156, 67],
                ["Arjun", "Circuit Lab", 130, 68],
              ].map(([n, e, q, a]) => (
                <tr key={n as string} className="border-t border-black/[0.06] dark:border-white/[0.08]">
                  <td className="py-2.5 pl-5">
                    <span className="block font-medium">{n}</span>
                    <span className="block text-xs text-zinc-500">{e}</span>
                  </td>
                  <td className="px-2 text-right text-zinc-600 tabular-nums dark:text-zinc-400">
                    {q}
                    <span className="hidden sm:inline"> answered</span>
                  </td>
                  <td className="w-32 pr-5">
                    <span className="flex items-center gap-2">
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/[0.08] dark:bg-white/10">
                        <span className="block h-full rounded-full bg-brand-600" style={{ width: `${a}%` }} />
                      </span>
                      <span className="w-8 text-right tabular-nums">{a}%</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Tile>

      {/* Close */}
      <section className="mx-auto mt-24 max-w-2xl text-center">
        <h2 className="text-4xl font-semibold tracking-[-0.025em] [text-wrap:balance] sm:text-5xl">Start with your events tonight.</h2>
        <p className="mt-4 text-lg text-zinc-600 dark:text-zinc-400">Free for every student and coach. No ads, no email address, nothing to install.</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
          <Link href="/signup" className="btn btn-primary px-6 py-3 text-[17px]">
            Create a free account
          </Link>
          <Link href="/signin" className="btn-link text-[17px]">
            Sign in ›
          </Link>
        </div>
      </section>
    </div>
  );
}

function Tile({
  eyebrow,
  title,
  body,
  href,
  cta,
  flip = false,
  children,
}: {
  eyebrow: string;
  title: string;
  body: string;
  href: string;
  cta: string;
  flip?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="mx-auto mt-24 grid max-w-5xl items-center gap-10 rounded-[28px] bg-white p-8 sm:p-12 md:grid-cols-2 dark:bg-zinc-900">
      <div className={flip ? "md:order-2" : ""}>
        <p className="eyebrow">{eyebrow}</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-[-0.02em] [text-wrap:balance] sm:text-4xl">{title}</h2>
        <p className="mt-4 text-[17px] leading-relaxed text-zinc-600 dark:text-zinc-400">{body}</p>
        <Link href={href} className="btn-link mt-6 inline-block text-[17px]">
          {cta} ›
        </Link>
      </div>
      <div className={flip ? "md:order-1" : ""}>{children}</div>
    </section>
  );
}
