import Link from "next/link";

export function Nav() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ink/90 backdrop-blur">
      <nav className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="font-mono text-sm font-medium tracking-[0.3em] text-bone"
        >
          VOX<span className="text-signal">●</span>
        </Link>
        <div className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/demo"
            className="rounded-md px-3 py-2 text-sm text-muted transition-colors hover:text-bone"
          >
            Demo
          </Link>
          <Link
            href="/login"
            className="rounded-md px-3 py-2 text-sm text-muted transition-colors hover:text-bone"
          >
            Log in
          </Link>
          <Link
            href="/signup"
            className="ml-1 inline-flex h-9 items-center rounded-md bg-signal px-4 text-sm font-medium text-ink transition-colors hover:bg-[#f2b355]"
          >
            Start free
          </Link>
        </div>
      </nav>
    </header>
  );
}
