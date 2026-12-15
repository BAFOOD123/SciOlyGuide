import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Link from "next/link";
import { getUser } from "@/lib/auth";
import { dbConfig } from "@/lib/db/config";
import { CommandPalette, SearchButton } from "@/components/shell/CommandPalette";
import { MobileTabs } from "@/components/shell/MobileTabs";
import { SiteNav, UserMenu } from "@/components/shell/SiteNav";
import { THEME_SCRIPT, ThemeSwitch } from "@/components/shell/theme";
import { signOut } from "./(auth)/actions";
import "./globals.css";

const sans = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", display: "swap" });

export const metadata: Metadata = {
  title: { default: "SciOlyGuide", template: "%s · SciOlyGuide" },
  description:
    "Free Science Olympiad study app for Division C: practice questions, timed tests, study guides and tools for all 23 events of the 2027 season.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#09090b" },
  ],
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-dvh">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 btn btn-primary">
          Skip to content
        </a>
        {dbConfig().ephemeral && (
          <div role="note" className="bg-amber-100 px-4 py-1.5 text-center text-xs font-medium text-amber-950 dark:bg-amber-900/50 dark:text-amber-100">
            Preview site: accounts and progress are temporary and reset when the server restarts.
          </div>
        )}
        <header className="sticky top-0 z-40 border-b border-zinc-200 bg-white/80 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80">
          <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-4">
            <Link href={user ? "/dashboard" : "/"} className="mr-1 flex shrink-0 items-center gap-2 font-bold tracking-tight sm:mr-3">
              <span aria-hidden className="grid size-7 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-fuchsia-600 font-mono text-sm font-bold text-white shadow-sm shadow-brand-700/30">
                S
              </span>
              <span>SciOlyGuide</span>
              <span className="chip hidden whitespace-nowrap bg-brand-100 text-brand-800 md:inline-flex dark:bg-brand-900/60 dark:text-brand-200">
                Div C · 2027
              </span>
            </Link>
            {user && (
              <div className="hidden sm:block">
                <SiteNav isAdmin={user.isAdmin} />
              </div>
            )}
            <div className="ml-auto flex items-center gap-2 text-sm">
              <SearchButton />
              {user ? (
                <UserMenu name={user.displayName} isAdmin={user.isAdmin} signOut={signOut} />
              ) : (
                <>
                  <div className="hidden md:block">
                    <ThemeSwitch compact />
                  </div>
                  <Link href="/signin" className="btn btn-ghost whitespace-nowrap px-3">
                    Sign in
                  </Link>
                  <Link href="/signup" className="btn btn-primary hidden whitespace-nowrap px-3 py-1.5 min-[420px]:inline-flex">
                    Create account
                  </Link>
                </>
              )}
            </div>
          </div>
        </header>
        <main id="main" className="mx-auto max-w-6xl px-4 py-8">
          {children}
        </main>
        <footer className={`mx-auto max-w-6xl px-4 text-xs text-zinc-500 ${user ? "pb-24 sm:pb-10" : "pb-10"}`}>
          SciOlyGuide is a free, student-made study tool. Not affiliated with or endorsed by Science Olympiad, Inc.
          Official rules are at{" "}
          <a className="underline" href="https://www.soinc.org" target="_blank" rel="noreferrer">
            soinc.org
          </a>
          .
        </footer>
        {user && <MobileTabs />}
        <CommandPalette />
      </body>
    </html>
  );
}
