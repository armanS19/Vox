import type { Metadata } from "next";
import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { DemoConsole } from "@/components/demo/demo-console";
import { LiveLine } from "@/components/live-line";

export const metadata: Metadata = {
  title: "Vox demo — record a voicemail, watch it become a ticket",
  description:
    "Record or upload a voicemail and watch Vox transcribe, classify, and log it live, then hear the generated callback.",
};

export default function DemoPage() {
  return (
    <>
      <Nav />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6">
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-signal">
          Live demo — no account needed
        </p>
        <h1 className="mt-3 font-display text-4xl font-semibold sm:text-5xl">
          The real pipeline, in your browser
        </h1>
        <p className="mt-3 max-w-xl text-muted">
          This runs the same transcription, classification, and voice
          synthesis a business account gets. Demo recordings stay in an
          isolated queue and never touch customer data.
        </p>
        <LiveLine className="mt-4" />
        <div className="mt-10">
          <DemoConsole />
        </div>
      </main>
      <Footer />
    </>
  );
}
