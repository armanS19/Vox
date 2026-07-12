"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/lib/use-auth";

/** Auth gate + header shared by every dashboard page. Redirects signed-out
 * visitors to /login; shows setup guidance when Supabase isn't configured. */
export function DashboardShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { configured, loading, user, supabase } = useAuth();

  useEffect(() => {
    if (configured && !loading && !user) router.replace("/login");
  }, [configured, loading, user, router]);

  if (!configured) {
    return (
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-16 sm:px-6">
        <h1 className="font-display text-2xl font-medium">
          Dashboard needs Supabase
        </h1>
        <p className="mt-3 text-muted">
          Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in
          web/.env.local, run the migrations in supabase/migrations/, and
          reload. The{" "}
          <Link href="/demo" className="text-signal underline">
            demo
          </Link>{" "}
          works without any of that.
        </p>
      </main>
    );
  }

  if (loading || !user) {
    return (
      <main className="flex flex-1 items-center justify-center py-24">
        <p className="font-mono text-xs text-muted">checking session…</p>
      </main>
    );
  }

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-line bg-ink/90 backdrop-blur">
        <nav className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="font-mono text-sm font-medium tracking-[0.3em] text-bone"
            >
              VOX<span className="text-signal">●</span>
            </Link>
            <Link
              href="/dashboard"
              className="text-sm text-muted transition-colors hover:text-bone"
            >
              Queue
            </Link>
            <Link
              href="/dashboard/new"
              className="text-sm text-muted transition-colors hover:text-bone"
            >
              Process a voicemail
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden font-mono text-xs text-muted sm:inline">
              {user.email}
            </span>
            <button
              onClick={async () => {
                await supabase?.auth.signOut();
                router.push("/");
              }}
              className="rounded-md border border-line px-3 py-1.5 text-sm text-muted transition-colors hover:border-signal/60 hover:text-signal"
            >
              Sign out
            </button>
          </div>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        {children}
      </main>
    </>
  );
}
