import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { getUser } from "@/lib/auth";
import { dbConfig } from "@/lib/db/config";
import { CommandPalette, SearchButton } from "@/components/shell/CommandPalette";
import { MobileTabs } from "@/components/shell/MobileTabs";
import { SiteNav, UserMenu } from "@/components/shell/SiteNav";
import { THEME_SCRIPT, ThemeSwitch } from "@/components/shell/theme";
import { signOut } from "./(auth)/actions";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "SciOlyGuide", template: "%s · SciOlyGuide" },
  description:
    "Free Science Olympiad study app for Division C: practice questions, timed tests, study guides and tools for all 23 events of the 2027 season.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f5f7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-dvh">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 btn btn-primary">
          Skip to content
        </a>
        {dbConfig().ephemeral && (
          <div role="note" className="bg-zinc-900 px-4 py-1.5 text-center text-xs text-zinc-200 dark:bg-zinc-800">
            Preview site: accounts and progress are temporary and reset when the server restarts.
          </div>
        )}
        <header className="material sticky top-0 z-40 border-b border-black/[0.08] dark:border-white/[0.1]">
          <div className="mx-auto flex h-13 max-w-6xl items-center gap-2 px-4">
            <Link href={user ? "/dashboard" : "/"} className="mr-1 flex shrink-0 items-baseline gap-2 sm:mr-4" aria-label="SciOlyGuide home">
              <span className="text-[17px] font-semibold tracking-[-0.02em]">SciOlyGuide</span>
              <span className="hidden whitespace-nowrap text-xs text-zinc-500 md:inline">Division C · 2027</span>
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
        <footer className={`mx-auto max-w-6xl border-t border-black/[0.08] px-4 pt-5 text-xs leading-relaxed text-zinc-500 dark:border-white/[0.1] ${user ? "pb-24 sm:pb-10" : "pb-10"}`}>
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
