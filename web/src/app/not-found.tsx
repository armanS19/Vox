import Link from "next/link";
import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";

export default function NotFound() {
  return (
    <>
      <Nav />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-start justify-center gap-4 px-4 py-24 sm:px-6">
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-alert">
          404 — no signal
        </p>
        <h1 className="font-display text-3xl font-medium">
          This page doesn’t exist.
        </h1>
        <p className="max-w-md text-muted">
          The address is wrong or the page moved. Nothing was lost — every
          real message still lands in the queue.
        </p>
        <Link
          href="/"
          className="mt-2 inline-flex h-11 items-center rounded-md bg-signal px-5 text-sm font-medium text-ink transition-colors hover:bg-signal-bright"
        >
          Back to the start
        </Link>
      </main>
      <Footer />
    </>
  );
}
