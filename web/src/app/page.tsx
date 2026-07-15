import Link from "next/link";
import { Nav } from "@/components/nav";
import { Footer } from "@/components/footer";
import { WaveformHero } from "@/components/waveform-hero";
import { LiveLine } from "@/components/live-line";

export default function Home() {
  return (
    <>
      <Nav />
      <main className="flex-1">
        <Hero />
        <HowItWorks />
        <WhyVox />
        <CtaBand />
      </main>
      <Footer />
    </>
  );
}

function Hero() {
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-20 pt-16 sm:px-6 lg:grid-cols-2 lg:gap-14 lg:pt-24">
      <div>
        <p className="mb-4 font-mono text-xs uppercase tracking-[0.25em] text-signal">
          For businesses that can’t answer every call
        </p>
        <h1 className="font-display text-5xl font-semibold leading-[0.95] sm:text-6xl">
          Voicemail in.
          <br />
          Ticket out.
        </h1>
        <p className="mt-5 max-w-md text-lg leading-relaxed text-muted">
          Vox listens to the voicemails you miss, writes down what the caller
          needs, ranks how urgent it is, and calls them back with a voice
          confirmation — before you’ve even seen your phone.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/demo"
            className="inline-flex h-12 items-center rounded-md bg-signal px-6 text-base font-medium text-ink transition-colors hover:bg-signal-bright"
          >
            Try the demo
          </Link>
          <Link
            href="/signup"
            className="inline-flex h-12 items-center rounded-md border border-line px-6 text-base text-bone transition-colors hover:border-signal/60 hover:text-signal"
          >
            Create an account
          </Link>
        </div>
        <LiveLine className="mt-5" />
      </div>
      <WaveformHero />
    </section>
  );
}

// The same four stages the demo console and the hero run — one signal
// chain, voicemail to callback, in pipeline order.
const steps = [
  {
    n: "01",
    tag: "voicemail",
    title: "A call goes unanswered",
    body: "The caller leaves a voicemail like they always have. Nothing changes on their end.",
    artifact: "REC 00:14 — new recording",
  },
  {
    n: "02",
    tag: "transcript",
    title: "Vox transcribes it",
    body: "Speech becomes text in seconds — names, numbers, and times included.",
    artifact: "“…my kitchen sink is flooding…”",
  },
  {
    n: "03",
    tag: "ticket",
    title: "The message becomes a ticket",
    body: "Intent and urgency are classified automatically. A flooding kitchen outranks a pricing question.",
    artifact: "TKT-0042 · booking · urgency 4",
  },
  {
    n: "04",
    tag: "callback",
    title: "The caller hears back",
    body: "A generated voice callback confirms the message landed and a real person will follow up.",
    artifact: "✓ callback placed — 00:09",
  },
];

function HowItWorks() {
  return (
    <section className="border-t border-line bg-slate/40">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <h2 className="font-display text-3xl font-semibold sm:text-4xl">
          From missed call to handled, in under a minute
        </h2>
        <ol className="mt-12 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => (
            <li key={s.n}>
              {/* stage header, styled like the console rail in the hero */}
              <div className="flex items-center gap-3 font-mono text-xs">
                <span className="text-signal">{s.n}</span>
                <span className="uppercase tracking-[0.2em] text-bone">
                  {s.tag}
                </span>
                <span aria-hidden="true" className="h-px flex-1 bg-line" />
              </div>
              <h3 className="mt-4 font-display text-lg font-medium">
                {s.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {s.body}
              </p>
              <p className="mt-3 border-l-2 border-line pl-3 font-mono text-xs text-muted">
                {s.artifact}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const reasons = [
  {
    title: "Nothing slips",
    body: "Every voicemail becomes a row in a queue you can actually work through — not an unread icon you dread.",
  },
  {
    title: "Urgent first",
    body: "Tickets arrive ranked 1–5. Open the dashboard and the thing that can’t wait is already at the top.",
  },
  {
    title: "Callers stop wondering",
    body: "A same-day voice confirmation tells them they were heard. That alone saves the lead.",
  },
];

function WhyVox() {
  return (
    <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
      <div className="grid gap-10 lg:grid-cols-3">
        {reasons.map((r) => (
          <div key={r.title}>
            <h3 className="font-display text-xl font-medium text-bone">
              {r.title}
            </h3>
            <p className="mt-3 leading-relaxed text-muted">{r.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function CtaBand() {
  return (
    <section className="border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-16 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="font-display text-3xl font-semibold sm:text-4xl">
            Hear it work
          </h2>
          <p className="mt-2 max-w-md text-muted">
            Record a voicemail in your browser and watch it turn into a ticket,
            live. No account needed.
          </p>
        </div>
        <Link
          href="/demo"
          className="inline-flex h-12 shrink-0 items-center rounded-md bg-signal px-6 text-base font-medium text-ink transition-colors hover:bg-signal-bright"
        >
          Try the demo
        </Link>
      </div>
    </section>
  );
}
