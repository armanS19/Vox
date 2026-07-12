import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";

export default function Home() {
  return (
    <>
      <Nav />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-start justify-center gap-4 px-4 py-24 sm:px-6">
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-signal">
          Landing page under construction
        </p>
        <h1 className="font-display text-4xl font-medium">
          Voicemail in. Ticket out.
        </h1>
      </main>
      <Footer />
    </>
  );
}
