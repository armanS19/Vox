"use client";

import { useRef, useState } from "react";
import { Recorder } from "@/components/demo/recorder";
import {
  initialPipeline,
  PipelineView,
  TicketResult,
  type PipelineState,
  type StageKey,
} from "@/components/demo/pipeline-view";
import { processVoicemail, type StageEvent, type Ticket } from "@/lib/api";
import { getSupabase } from "@/lib/supabase";

type Mode = "input" | "processing" | "done" | "error";

/** With `authenticated`, the signed-in owner's token rides along and the
 * backend routes the ticket to their real queue instead of demo_tickets. */
export function DemoConsole({ authenticated }: { authenticated?: boolean }) {
  const [mode, setMode] = useState<Mode>("input");
  const [pipeline, setPipeline] = useState<PipelineState>(initialPipeline);
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const run = async (blob: Blob, filename: string) => {
    setMode("processing");
    setPipeline(initialPipeline);
    setTicket(null);
    setError(null);
    try {
      let accessToken: string | undefined;
      if (authenticated) {
        const { data } = (await getSupabase()?.auth.getSession()) ?? {};
        accessToken = data?.session?.access_token;
      }
      await processVoicemail(
        blob,
        filename,
        (event: StageEvent) => {
          if (event.stage === "complete") {
            if (event.ticket) setTicket(event.ticket);
            return;
          }
          const key = event.stage as StageKey;
          setPipeline((p) => ({
            ...p,
            [key]: {
              status: event.status === "start" ? "active" : "done",
              event: event.status === "done" ? event : p[key].event,
            },
          }));
        },
        accessToken,
      );
      setMode("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "The pipeline failed.");
      setMode("error");
    }
  };

  const onFileChosen = (file: File | null) => {
    if (!file) return;
    if (!file.type.startsWith("audio/")) {
      setError(`That file is ${file.type || "unknown"} — Vox needs audio.`);
      return;
    }
    void run(file, file.name);
  };

  const reset = () => {
    setMode("input");
    setPipeline(initialPipeline);
    setTicket(null);
    setError(null);
  };

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section aria-label="Leave a voicemail">
        <h2 className="font-display text-lg font-medium">
          1 — Leave a voicemail
        </h2>
        <p className="mt-1 text-sm text-muted">
          Say who you are, what you need, and how to reach you. Or upload an
          audio file you already have.
        </p>
        <div className="mt-4">
          <Recorder onRecorded={run} disabled={mode === "processing"} />
        </div>
        <div className="mt-4 flex items-center gap-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="audio/*"
            className="sr-only"
            onChange={(e) => onFileChosen(e.target.files?.[0] ?? null)}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={mode === "processing"}
            className="inline-flex h-10 items-center rounded-md border border-line px-4 text-sm text-bone transition-colors hover:border-signal/60 hover:text-signal disabled:pointer-events-none disabled:opacity-40"
          >
            Upload an audio file
          </button>
          {mode === "done" && (
            <button
              onClick={reset}
              className="inline-flex h-10 items-center rounded-md px-3 text-sm text-muted transition-colors hover:text-bone"
            >
              Run another
            </button>
          )}
        </div>
        <p className="mt-6 rounded-md border border-line bg-slate p-3 font-mono text-xs leading-relaxed text-muted">
          Stuck for words? Try: “Hi, this is Sam. Our office AC died and it’s
          34 degrees in here — we need someone today. Call me back at
          555-0142.”
        </p>
      </section>

      <section aria-label="Pipeline" aria-live="polite">
        <h2 className="font-display text-lg font-medium">
          2 — Watch it become a ticket
        </h2>
        <p className="mt-1 text-sm text-muted">
          Each stage below runs for real — nothing here is mocked.
        </p>
        <div className="mt-4">
          <PipelineView state={pipeline} />
        </div>
        {error && (
          <p className="mt-4 rounded-md border border-alert/40 bg-slate p-3 text-sm text-bone">
            <span className="mb-1 block font-mono text-xs uppercase tracking-[0.2em] text-alert">
              error
            </span>
            {error}
          </p>
        )}
        {ticket && mode === "done" && (
          <div className="mt-4">
            <TicketResult ticket={ticket} />
          </div>
        )}
      </section>
    </div>
  );
}
